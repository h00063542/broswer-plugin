/**
 * 断言右键菜单处理
 * 管理断言相关的上下文菜单
 */

import type { AssertionType } from '@/types/action-types';

/** 断言菜单项配置 */
export interface AssertionMenuItem {
  id: string;
  type: AssertionType;
  title: string;
  needsInput: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
}

/** 断言菜单项列表 */
export const ASSERTION_MENU_ITEMS: AssertionMenuItem[] = [
  {
    id: 'assert-exists',
    type: 'exists',
    title: '元素存在',
    needsInput: false,
  },
  {
    id: 'assert-visible',
    type: 'visible',
    title: '元素可见',
    needsInput: false,
  },
  {
    id: 'assert-text',
    type: 'text',
    title: '文本内容...',
    needsInput: true,
    inputLabel: '期望的文本内容',
    inputPlaceholder: '请输入期望的文本',
  },
  {
    id: 'assert-attribute',
    type: 'attribute',
    title: '属性值...',
    needsInput: true,
    inputLabel: '属性名和期望值',
    inputPlaceholder: '属性名=期望值',
  },
  {
    id: 'assert-url',
    type: 'url',
    title: 'URL 匹配...',
    needsInput: true,
    inputLabel: '期望的 URL',
    inputPlaceholder: '请输入期望的 URL 或正则表达式',
  },
];

/**
 * 创建断言上下文菜单
 */
export function createAssertionMenus(): void {
  // 先清除已有菜单
  chrome.contextMenus.removeAll(() => {
    // 创建父菜单
    chrome.contextMenus.create({
      id: 'add-assertion',
      title: '✅ 添加断言',
      contexts: ['all'],
    });

    // 创建子菜单
    ASSERTION_MENU_ITEMS.forEach(item => {
      chrome.contextMenus.create({
        id: item.id,
        parentId: 'add-assertion',
        title: item.title,
        contexts: ['all'],
      });
    });

    console.log('断言菜单已创建');
  });
}

/**
 * 根据菜单 ID 获取断言类型
 */
export function getAssertionTypeFromMenuId(menuId: string): AssertionType | null {
  const item = ASSERTION_MENU_ITEMS.find(i => i.id === menuId);
  return item?.type || null;
}

/**
 * 根据菜单 ID 获取菜单项配置
 */
export function getMenuItemById(menuId: string): AssertionMenuItem | null {
  return ASSERTION_MENU_ITEMS.find(i => i.id === menuId) || null;
}

/**
 * 检查断言类型是否需要用户输入
 */
export function assertionNeedsInput(type: AssertionType): boolean {
  const item = ASSERTION_MENU_ITEMS.find(i => i.type === type);
  return item?.needsInput || false;
}

