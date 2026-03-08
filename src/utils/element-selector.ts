/**
 * 元素选择器工具
 * 用于生成稳定的元素选择器
 */

import type { SelectorStrategy } from '@/models/element-info';

/** 简化的元素信息（用于快速获取） */
export interface SimpleElementInfo {
  tagName: string;
  id?: string;
  className?: string;
  name?: string;
  type?: string;
  value?: string;
  textContent?: string;
  href?: string;
  src?: string;
  placeholder?: string;
  ariaLabel?: string;
  dataTestId?: string;
  role?: string;
  innerText?: string;
  classList: string[];
  attributes: Record<string, string>;
  rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  selectors: SelectorStrategy[];
}

/**
 * 获取元素完整信息
 */
export function getElementInfo(element: Element): SimpleElementInfo {
  const rect = element.getBoundingClientRect();

  return {
    tagName: element.tagName.toLowerCase(),
    id: element.id || undefined,
    className: element.className || undefined,
    name: element.getAttribute('name') || undefined,
    type: element.getAttribute('type') || undefined,
    value: (element as HTMLInputElement).value || undefined,
    textContent: element.textContent?.trim().slice(0, 100) || undefined,
    href: element.getAttribute('href') || undefined,
    src: element.getAttribute('src') || undefined,
    placeholder: element.getAttribute('placeholder') || undefined,
    ariaLabel: element.getAttribute('aria-label') || undefined,
    dataTestId: element.getAttribute('data-testid') || element.getAttribute('data-test-id') || undefined,
    role: element.getAttribute('role') || undefined,
    innerText: (element as HTMLElement).innerText?.slice(0, 100) || undefined,
    classList: Array.from(element.classList),
    attributes: getRelevantAttributes(element),
    rect: {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    },
    selectors: generateSelectors(element),
  };
}

/**
 * 获取相关属性
 */
function getRelevantAttributes(element: Element): Record<string, string> {
  const relevantAttrs = ['data-testid', 'data-test-id', 'data-cy', 'data-qa', 
    'aria-label', 'aria-labelledby', 'aria-describedby', 'title', 'alt'];
  
  const attrs: Record<string, string> = {};
  
  for (const attr of relevantAttrs) {
    const value = element.getAttribute(attr);
    if (value) {
      attrs[attr] = value;
    }
  }
  
  return attrs;
}

/**
 * 生成多个选择器策略
 */
export function generateSelectors(element: Element): SelectorStrategy[] {
  const selectors: SelectorStrategy[] = [];

  // 1. data-testid（最稳定）
  const testId = element.getAttribute('data-testid') || element.getAttribute('data-test-id');
  if (testId) {
    selectors.push({
      type: 'data-testid',
      value: `[data-testid="${testId}"]`,
      confidence: 1,
    });
  }

  // 2. ID 选择器
  if (element.id && isValidId(element.id)) {
    selectors.push({
      type: 'id',
      value: `#${CSS.escape(element.id)}`,
      confidence: 0.9,
    });
  }

  // 3. aria-label
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) {
    selectors.push({
      type: 'aria',
      value: `[aria-label="${ariaLabel}"]`,
      confidence: 0.8,
    });
  }

  // 4. name 属性（表单元素）
  const name = element.getAttribute('name');
  if (name) {
    selectors.push({
      type: 'css',
      value: `[name="${name}"]`,
      confidence: 0.75,
    });
  }

  // 5. 组合选择器（标签+类名）
  const combinedSelector = generateCombinedSelector(element);
  if (combinedSelector) {
    selectors.push({
      type: 'class',
      value: combinedSelector,
      confidence: 0.6,
    });
  }

  // 6. CSS 路径选择器
  const cssPath = generateCssPath(element);
  if (cssPath) {
    selectors.push({
      type: 'css',
      value: cssPath,
      confidence: 0.5,
    });
  }

  // 7. XPath（作为备选）
  const xpath = generateXPath(element);
  if (xpath) {
    selectors.push({
      type: 'xpath',
      value: xpath,
      confidence: 0.4,
    });
  }

  return selectors.sort((a, b) => b.confidence - a.confidence);
}

/**
 * 验证 ID 是否有效（排除动态生成的 ID）
 */
function isValidId(id: string): boolean {
  // 排除看起来像是自动生成的 ID
  if (/^[0-9]/.test(id)) return false;
  if (/^(ember|react|vue|angular|ng-|:r)[0-9]/.test(id)) return false;
  if (id.length > 50) return false;
  if (/[0-9a-f]{8,}/i.test(id)) return false; // UUID-like
  return true;
}

/**
 * 生成组合选择器
 */
function generateCombinedSelector(element: Element): string | null {
  const tag = element.tagName.toLowerCase();
  const classes = Array.from(element.classList)
    .filter(c => !c.match(/^(active|hover|focus|selected|disabled|ng-|ember-)/))
    .slice(0, 2);

  if (classes.length === 0) {
    // 尝试使用属性
    const type = element.getAttribute('type');
    if (type) {
      return `${tag}[type="${type}"]`;
    }
    return null;
  }

  const classSelector = classes.map(c => `.${CSS.escape(c)}`).join('');
  return `${tag}${classSelector}`;
}

/**
 * 生成 CSS 选择器
 */
export function generateSelector(element: Element): string {
  const selectors = generateSelectors(element);
  return selectors[0]?.value || '';
}

/**
 * 生成 CSS 路径
 */
export function generateCssPath(element: Element, maxDepth = 5): string {
  const path: string[] = [];
  let current: Element | null = element;
  let depth = 0;

  while (current && current !== document.documentElement && depth < maxDepth) {
    let selector = current.tagName.toLowerCase();

    // 添加 ID
    if (current.id && isValidId(current.id)) {
      return `#${CSS.escape(current.id)} ${path.reverse().join(' > ')}`.trim();
    }

    // 添加 nth-child
    const parent: Element | null = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children) as Element[];
      const sameTagSiblings = siblings.filter((s: Element) => s.tagName === current!.tagName);
      
      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.push(selector);
    current = parent;
    depth++;
  }

  return path.reverse().join(' > ');
}

/**
 * 生成 XPath
 */
export function generateXPath(element: Element): string {
  const paths: string[] = [];
  let current: Element | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let path = current.tagName.toLowerCase();
    
    // 如果有 ID，直接返回
    if (current.id && isValidId(current.id)) {
      return `//*[@id="${current.id}"]${paths.length ? '/' + paths.reverse().join('/') : ''}`;
    }

    // 计算同名兄弟中的位置
    const parent = current.parentNode;
    if (parent) {
      const children = Array.from(parent.children) as Element[];
      const siblings = children.filter(
        (child: Element) => child.tagName === current!.tagName
      );
      
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        path += `[${index}]`;
      }
    }

    paths.push(path);
    current = current.parentElement;
  }

  return '/' + paths.reverse().join('/');
}
