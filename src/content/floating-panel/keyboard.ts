/**
 * 悬浮面板快捷键处理
 */

/** 快捷键配置 */
const SHORTCUT = {
  ctrl: true,
  shift: true,
  key: 'R',
};

/** 切换回调 */
let onToggle: (() => void) | null = null;

/**
 * 键盘事件处理
 */
function handleKeyDown(e: KeyboardEvent): void {
  // 检查是否匹配快捷键 Ctrl+Shift+R
  if (e.ctrlKey === SHORTCUT.ctrl && 
      e.shiftKey === SHORTCUT.shift && 
      e.key.toUpperCase() === SHORTCUT.key) {
    e.preventDefault();
    e.stopPropagation();
    
    if (onToggle) {
      onToggle();
    }
  }
}

/**
 * 初始化快捷键监听
 */
export function initKeyboardShortcuts(toggleCallback: () => void): void {
  onToggle = toggleCallback;
  document.addEventListener('keydown', handleKeyDown, true);
}

/**
 * 销毁快捷键监听
 */
export function destroyKeyboardShortcuts(): void {
  document.removeEventListener('keydown', handleKeyDown, true);
  onToggle = null;
}

/**
 * 获取快捷键描述
 */
export function getShortcutDescription(): string {
  const parts: string[] = [];
  if (SHORTCUT.ctrl) parts.push('Ctrl');
  if (SHORTCUT.shift) parts.push('Shift');
  parts.push(SHORTCUT.key);
  return parts.join('+');
}

