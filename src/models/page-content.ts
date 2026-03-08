/**
 * 页面内容模型
 * 用于存储页面纯文本内容，支持去重
 */

/**
 * 页面内容接口
 */
export interface PageContent {
  /** 内容哈希ID */
  id: string;
  /** 页面纯文本内容 */
  textContent: string;
  /** 页面URL */
  url: string;
  /** 页面标题 */
  title: string;
  /** 首次捕获时间 */
  timestamp: number;
  /** 字符数 */
  charCount: number;
}

/**
 * 创建页面内容对象
 */
export function createPageContent(
  id: string,
  textContent: string,
  url: string,
  title: string
): PageContent {
  return {
    id,
    textContent,
    url,
    title,
    timestamp: Date.now(),
    charCount: textContent.length,
  };
}
