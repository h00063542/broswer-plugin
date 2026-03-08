/**
 * 元素选择器生成器
 * 为 DOM 元素生成稳定、唯一的选择器
 */

/** 选择器类型 */
export type SelectorType = 'data-testid' | 'id' | 'aria' | 'class' | 'xpath' | 'css';

/** 选择器策略 */
export interface SelectorStrategy {
  type: SelectorType;
  value: string;
  confidence: number;
}

/**
 * 检查是否为动态生成的 ID
 */
export function isGeneratedId(id: string): boolean {
  const patterns = [
    /^[a-f0-9]{8,}$/i,           // 纯十六进制
    /^[a-z]+[_-][0-9]+$/i,       // 前缀_数字
    /^[a-z]+-[a-f0-9-]{36}$/i,   // 前缀-UUID
    /^:r[0-9]+:$/i,              // React 生成的 ID
    /^\d+$/,                      // 纯数字
    /^ember\d+$/i,               // Ember.js
    /^ext-gen\d+$/i,             // ExtJS
    /^ng-\d+$/i,                 // Angular
    /^react-select-/i,           // React Select
    /^headlessui-/i,             // Headless UI
    /^radix-/i,                  // Radix UI
  ];
  return patterns.some(pattern => pattern.test(id));
}

/**
 * 获取唯一类名选择器
 */
function getUniqueClassSelector(element: Element): string | null {
  // 过滤掉状态类和常见的动态类
  const excludePatterns = [
    /^(active|hover|focus|selected|disabled|hidden|visible|open|closed)$/i,
    /^(is-|has-|js-)/i,
    /^(ng-|v-|react-)/i,
    /^_/,  // 通常是 CSS Modules 生成的
  ];

  const classes = Array.from(element.classList).filter(
    cls => !excludePatterns.some(pattern => pattern.test(cls))
  );

  if (classes.length === 0) return null;

  // 尝试找到唯一的类组合
  const tag = element.tagName.toLowerCase();
  
  // 首先尝试单个类
  for (const cls of classes) {
    const selector = `${tag}.${cls}`;
    try {
      const matches = document.querySelectorAll(selector);
      if (matches.length === 1 && matches[0] === element) {
        return selector;
      }
    } catch {
      continue;
    }
  }

  // 尝试类组合
  if (classes.length >= 2) {
    const selector = `${tag}.${classes.slice(0, 3).join('.')}`;
    try {
      const matches = document.querySelectorAll(selector);
      if (matches.length === 1 && matches[0] === element) {
        return selector;
      }
    } catch {
      // 忽略无效选择器
    }
  }

  return null;
}

/**
 * 获取基于属性的 CSS 选择器
 */
function getAttributeSelector(element: Element): string | null {
  const tag = element.tagName.toLowerCase();
  const attrs: string[] = [];

  // 优先使用有意义的属性
  const meaningfulAttrs = ['name', 'type', 'placeholder', 'title', 'alt', 'href', 'src'];
  
  for (const attr of meaningfulAttrs) {
    const value = element.getAttribute(attr);
    if (value && value.length < 50) {
      attrs.push(`[${attr}="${escapeAttrValue(value)}"]`);
      
      // 检查是否唯一
      const selector = `${tag}${attrs.join('')}`;
      try {
        const matches = document.querySelectorAll(selector);
        if (matches.length === 1 && matches[0] === element) {
          return selector;
        }
      } catch {
        continue;
      }
    }
  }

  return attrs.length > 0 ? `${tag}${attrs.join('')}` : null;
}

/**
 * 转义属性值中的特殊字符
 */
function escapeAttrValue(value: string): string {
  return value.replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

/**
 * 获取 XPath
 */
export function getXPath(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.body) {
    let index = 1;
    let sibling: Element | null = current.previousElementSibling;
    
    while (sibling) {
      if (sibling.tagName === current.tagName) {
        index++;
      }
      sibling = sibling.previousElementSibling;
    }

    // 检查是否有相同标签的后续兄弟
    let hasNextSibling = false;
    sibling = current.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === current.tagName) {
        hasNextSibling = true;
        break;
      }
      sibling = sibling.nextElementSibling;
    }

    const tagName = current.tagName.toLowerCase();
    const part = (index > 1 || hasNextSibling) ? `${tagName}[${index}]` : tagName;
    parts.unshift(part);

    current = current.parentElement;
  }

  return '//' + parts.join('/');
}

/**
 * 获取 DOM 路径（用于调试）
 */
export function getDomPath(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;
  let depth = 0;
  const maxDepth = 5;

  while (current && current !== document.body && depth < maxDepth) {
    let part = current.tagName.toLowerCase();
    
    if (current.id && !isGeneratedId(current.id)) {
      part += `#${current.id}`;
    } else if (current.classList.length > 0) {
      const cls = Array.from(current.classList)
        .filter(c => c.length < 20)
        .slice(0, 2)
        .join('.');
      if (cls) {
        part += `.${cls}`;
      }
    }
    
    parts.unshift(part);
    current = current.parentElement;
    depth++;
  }

  return parts.join(' > ');
}

/**
 * 生成元素的所有可用选择器
 */
export function generateSelectors(element: Element): SelectorStrategy[] {
  const selectors: SelectorStrategy[] = [];

  // 1. data-testid / data-test (最高优先级)
  const testId = element.getAttribute('data-testid') || 
                 element.getAttribute('data-test') ||
                 element.getAttribute('data-cy');
  if (testId) {
    const attr = element.hasAttribute('data-testid') ? 'data-testid' : 
                 element.hasAttribute('data-test') ? 'data-test' : 'data-cy';
    selectors.push({
      type: 'data-testid',
      value: `[${attr}="${escapeAttrValue(testId)}"]`,
      confidence: 1.0,
    });
  }

  // 2. ID 选择器（非动态生成）
  if (element.id && !isGeneratedId(element.id)) {
    selectors.push({
      type: 'id',
      value: `#${element.id}`,
      confidence: 0.95,
    });
  }

  // 3. ARIA 属性
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.length < 50) {
    selectors.push({
      type: 'aria',
      value: `[aria-label="${escapeAttrValue(ariaLabel)}"]`,
      confidence: 0.85,
    });
  }

  // 4. Role + 文本内容
  const role = element.getAttribute('role');
  if (role) {
    const text = element.textContent?.trim().slice(0, 30);
    if (text) {
      selectors.push({
        type: 'aria',
        value: `[role="${role}"]:has-text("${escapeAttrValue(text)}")`,
        confidence: 0.8,
      });
    } else {
      selectors.push({
        type: 'aria',
        value: `[role="${role}"]`,
        confidence: 0.7,
      });
    }
  }

  // 5. 唯一类名选择器
  const classSelector = getUniqueClassSelector(element);
  if (classSelector) {
    selectors.push({
      type: 'class',
      value: classSelector,
      confidence: 0.65,
    });
  }

  // 6. 属性选择器
  const attrSelector = getAttributeSelector(element);
  if (attrSelector) {
    selectors.push({
      type: 'css',
      value: attrSelector,
      confidence: 0.6,
    });
  }

  // 7. 文本内容选择器（对于按钮、链接等）
  const tag = element.tagName.toLowerCase();
  if (['button', 'a', 'label'].includes(tag)) {
    const text = element.textContent?.trim();
    if (text && text.length < 30 && text.length > 0) {
      selectors.push({
        type: 'css',
        value: `${tag}:has-text("${escapeAttrValue(text)}")`,
        confidence: 0.55,
      });
    }
  }

  // 8. XPath（最后备选）
  const xpath = getXPath(element);
  selectors.push({
    type: 'xpath',
    value: xpath,
    confidence: 0.4,
  });

  // 按置信度排序
  return selectors.sort((a, b) => b.confidence - a.confidence);
}

/**
 * 获取最佳选择器
 */
export function getBestSelector(element: Element): string {
  const selectors = generateSelectors(element);
  return selectors.length > 0 ? selectors[0].value : '';
}

/**
 * 测试选择器是否能唯一匹配元素
 */
export function testSelector(selector: string, element: Element): boolean {
  try {
    // XPath 选择器
    if (selector.startsWith('//')) {
      const result = document.evaluate(
        selector,
        document,
        null,
        XPathResult.FIRST_ORDERED_NODE_TYPE,
        null
      );
      return result.singleNodeValue === element;
    }
    
    // CSS 选择器
    const matches = document.querySelectorAll(selector);
    return matches.length === 1 && matches[0] === element;
  } catch {
    return false;
  }
}

