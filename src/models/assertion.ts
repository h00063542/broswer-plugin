/**
 * 断言模型
 * 表示用户添加的验证检查点
 */

import { generateUUID } from '@/utils/helpers';
import type { ElementInfo } from './element-info';
import type { AssertionType } from '@/types/action-types';

/** 断言接口 */
export interface Assertion {
  /** 唯一标识符 */
  id: string;
  /** 断言类型 */
  type: AssertionType;
  /** 目标元素 */
  element: ElementInfo | null;
  /** 期望值（文本内容、属性值断言使用） */
  expectedValue?: string;
  /** 属性名（属性值断言使用） */
  attributeName?: string;
  /** 用户自定义描述 */
  description?: string;
  /** 创建时间戳 */
  timestamp: number;
  /** 创建时的页面 URL */
  pageUrl: string;
}

/** 创建断言的参数 */
export type CreateAssertionParams = Omit<Assertion, 'id' | 'timestamp'>;

/**
 * 创建断言
 */
export function createAssertion(params: CreateAssertionParams): Assertion {
  return {
    id: generateUUID(),
    timestamp: Date.now(),
    ...params,
  };
}

/**
 * 创建元素存在断言
 */
export function createExistsAssertion(
  element: ElementInfo,
  pageUrl: string,
  description?: string
): Assertion {
  return createAssertion({
    type: 'exists',
    element,
    pageUrl,
    description: description || '验证元素存在',
  });
}

/**
 * 创建元素可见断言
 */
export function createVisibleAssertion(
  element: ElementInfo,
  pageUrl: string,
  description?: string
): Assertion {
  return createAssertion({
    type: 'visible',
    element,
    pageUrl,
    description: description || '验证元素可见',
  });
}

/**
 * 创建文本内容断言
 */
export function createTextAssertion(
  element: ElementInfo,
  expectedValue: string,
  pageUrl: string,
  description?: string
): Assertion {
  return createAssertion({
    type: 'text',
    element,
    expectedValue,
    pageUrl,
    description: description || `验证文本内容: "${expectedValue}"`,
  });
}

/**
 * 创建属性值断言
 */
export function createAttributeAssertion(
  element: ElementInfo,
  attributeName: string,
  expectedValue: string,
  pageUrl: string,
  description?: string
): Assertion {
  return createAssertion({
    type: 'attribute',
    element,
    attributeName,
    expectedValue,
    pageUrl,
    description: description || `验证属性 ${attributeName}="${expectedValue}"`,
  });
}

/**
 * 创建 URL 断言
 */
export function createUrlAssertion(
  expectedValue: string,
  pageUrl: string,
  description?: string
): Assertion {
  return createAssertion({
    type: 'url',
    element: null,
    expectedValue,
    pageUrl,
    description: description || `验证 URL: "${expectedValue}"`,
  });
}

/**
 * 验证断言参数是否有效
 */
export function validateAssertionParams(
  type: AssertionType,
  element: ElementInfo | null,
  expectedValue?: string,
  attributeName?: string
): { valid: boolean; error?: string } {
  switch (type) {
    case 'exists':
    case 'visible':
      if (!element) {
        return { valid: false, error: '元素存在/可见断言需要选择目标元素' };
      }
      break;
    
    case 'text':
      if (!element) {
        return { valid: false, error: '文本内容断言需要选择目标元素' };
      }
      if (!expectedValue) {
        return { valid: false, error: '文本内容断言需要输入期望值' };
      }
      break;
    
    case 'attribute':
      if (!element) {
        return { valid: false, error: '属性值断言需要选择目标元素' };
      }
      if (!attributeName) {
        return { valid: false, error: '属性值断言需要输入属性名' };
      }
      if (!expectedValue) {
        return { valid: false, error: '属性值断言需要输入期望值' };
      }
      break;
    
    case 'url':
      if (!expectedValue) {
        return { valid: false, error: 'URL 断言需要输入期望的 URL' };
      }
      break;
  }

  return { valid: true };
}

