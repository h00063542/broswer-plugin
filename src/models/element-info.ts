/**
 * 元素信息模型
 * 表示页面上的一个 DOM 元素
 */

// 元素信息模型不需要 UUID

/** 选择器类型 */
export type SelectorType = 'data-testid' | 'id' | 'aria' | 'class' | 'xpath' | 'css';

/** 选择器策略 */
export interface SelectorStrategy {
  /** 选择器类型 */
  type: SelectorType;
  /** 选择器值 */
  value: string;
  /** 置信度 (0-1) */
  confidence: number;
}

/** iframe 信息 */
export interface FrameInfo {
  /** iframe 的选择器 */
  frameSelector: string;
  /** 是否跨域 */
  isCrossOrigin: boolean;
}

/** 边界矩形 */
export interface BoundingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 元素信息接口 */
export interface ElementInfo {
  /** 元素标签名（小写） */
  tagName: string;
  /** 元素选择器列表（按优先级排序） */
  selectors: SelectorStrategy[];
  /** 元素的 id 属性 */
  id?: string;
  /** 元素的 class 列表 */
  classList: string[];
  /** 元素的文本内容（截取前 100 字符） */
  textContent?: string;
  /** 元素的 innerText（截取前 100 字符） */
  innerText?: string;
  /** 元素在 DOM 中的路径（用于调试） */
  domPath: string;
  /** 元素的边界矩形 */
  boundingRect: BoundingRect;
  /** 所在 iframe 的信息（如果在 iframe 中） */
  frameInfo?: FrameInfo;
}

/**
 * 从 DOM 元素创建元素信息
 */
export function createElementInfo(element: Element): ElementInfo {
  const rect = element.getBoundingClientRect();
  
  return {
    tagName: element.tagName.toLowerCase(),
    selectors: generateSelectors(element),
    id: element.id || undefined,
    classList: Array.from(element.classList),
    textContent: truncateText(element.textContent),
    innerText: truncateText((element as HTMLElement).innerText),
    domPath: getDomPath(element),
    boundingRect: {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    },
    frameInfo: getFrameInfo(element),
  };
}

/**
 * 生成元素选择器列表
 */
export function generateSelectors(element: Element): SelectorStrategy[] {
  const selectors: SelectorStrategy[] = [];

  // 1. data-testid (最高优先级)
  const testId = element.getAttribute('data-testid') || element.getAttribute('data-test');
  if (testId) {
    selectors.push({
      type: 'data-testid',
      value: `[data-testid="${testId}"]`,
      confidence: 1.0,
    });
  }

  // 2. ID 选择器（检查是否为动态生成）
  if (element.id && !isGeneratedId(element.id)) {
    selectors.push({
      type: 'id',
      value: `#${element.id}`,
      confidence: 0.9,
    });
  }

  // 3. ARIA 属性
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) {
    selectors.push({
      type: 'aria',
      value: `[aria-label="${ariaLabel}"]`,
      confidence: 0.8,
    });
  }

  const role = element.getAttribute('role');
  if (role) {
    selectors.push({
      type: 'aria',
      value: `[role="${role}"]`,
      confidence: 0.7,
    });
  }

  // 4. 唯一类名组合
  const uniqueClassSelector = getUniqueClassSelector(element);
  if (uniqueClassSelector) {
    selectors.push({
      type: 'class',
      value: uniqueClassSelector,
      confidence: 0.6,
    });
  }

  // 5. CSS 选择器（基于标签和属性）
  const cssSelector = getCssSelector(element);
  if (cssSelector) {
    selectors.push({
      type: 'css',
      value: cssSelector,
      confidence: 0.5,
    });
  }

  // 6. XPath（最后备选）
  const xpath = getXPath(element);
  selectors.push({
    type: 'xpath',
    value: xpath,
    confidence: 0.4,
  });

  return selectors;
}

/**
 * 获取最佳选择器
 */
export function getBestSelector(element: Element): string {
  const selectors = generateSelectors(element);
  return selectors.length > 0 ? selectors[0].value : '';
}

/**
 * 检查是否为动态生成的 ID
 */
function isGeneratedId(id: string): boolean {
  const patterns = [
    /^[a-f0-9]{8,}$/i,           // 纯十六进制
    /^[a-z]+[_-][0-9]+$/i,       // 前缀_数字 或 前缀-数字
    /^[a-z]+-[a-f0-9-]{36}$/i,   // 前缀-UUID
    /^:r[0-9]+:$/i,              // React 生成的 ID
    /^\d+$/,                      // 纯数字
    /^ember\d+$/i,               // Ember.js
    /^ext-gen\d+$/i,             // ExtJS
    /^ng-\d+$/i,                 // Angular
  ];
  return patterns.some(pattern => pattern.test(id));
}

/**
 * 获取唯一类名选择器
 */
function getUniqueClassSelector(element: Element): string | null {
  const classes = Array.from(element.classList).filter(
    cls => !cls.match(/^(active|hover|focus|selected|disabled|hidden|visible)$/i)
  );

  if (classes.length === 0) return null;

  // 尝试找到唯一的类组合
  const selector = `${element.tagName.toLowerCase()}.${classes.join('.')}`;
  try {
    const matches = document.querySelectorAll(selector);
    if (matches.length === 1) {
      return selector;
    }
  } catch {
    // 忽略无效选择器
  }

  return null;
}

/**
 * 获取 CSS 选择器
 */
function getCssSelector(element: Element): string | null {
  const tag = element.tagName.toLowerCase();
  const attrs: string[] = [];

  // 添加常用属性
  const name = element.getAttribute('name');
  if (name) attrs.push(`[name="${name}"]`);

  const type = element.getAttribute('type');
  if (type) attrs.push(`[type="${type}"]`);

  const placeholder = element.getAttribute('placeholder');
  if (placeholder) attrs.push(`[placeholder="${placeholder}"]`);

  if (attrs.length > 0) {
    const selector = `${tag}${attrs.join('')}`;
    try {
      const matches = document.querySelectorAll(selector);
      if (matches.length === 1) {
        return selector;
      }
    } catch {
      // 忽略无效选择器
    }
  }

  return null;
}

/**
 * 获取 XPath
 */
function getXPath(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let index = 1;
    let sibling: Element | null = current.previousElementSibling;
    
    while (sibling) {
      if (sibling.tagName === current.tagName) {
        index++;
      }
      sibling = sibling.previousElementSibling;
    }

    const tagName = current.tagName.toLowerCase();
    const part = index > 1 ? `${tagName}[${index}]` : tagName;
    parts.unshift(part);

    current = current.parentElement;
  }

  return '/' + parts.join('/');
}

/**
 * 获取 DOM 路径
 */
function getDomPath(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;

  while (current && current !== document.body) {
    let part = current.tagName.toLowerCase();
    if (current.id) {
      part += `#${current.id}`;
    } else if (current.classList.length > 0) {
      part += `.${Array.from(current.classList).slice(0, 2).join('.')}`;
    }
    parts.unshift(part);
    current = current.parentElement;
  }

  return parts.join(' > ');
}

/**
 * 获取 iframe 信息
 */
function getFrameInfo(element: Element): FrameInfo | undefined {
  const ownerDocument = element.ownerDocument;
  const defaultView = ownerDocument?.defaultView;

  if (defaultView && defaultView !== window.top) {
    // 在 iframe 中
    try {
      const frameElement = defaultView.frameElement;
      if (frameElement) {
        return {
          frameSelector: getBestSelector(frameElement),
          isCrossOrigin: false,
        };
      }
    } catch {
      // 跨域 iframe
      return {
        frameSelector: '',
        isCrossOrigin: true,
      };
    }
  }

  return undefined;
}

/**
 * 截取文本
 */
function truncateText(text: string | null | undefined, maxLength = 100): string | undefined {
  if (!text) return undefined;
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return trimmed.slice(0, maxLength - 3) + '...';
}

