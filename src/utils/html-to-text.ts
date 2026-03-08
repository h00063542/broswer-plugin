/**
 * HTML 转 Markdown 工具函数
 * 用于将页面 innerHTML 转换为 Markdown 格式
 */

/** 最大内容长度 (100KB) */
const MAX_CONTENT_LENGTH = 100000;

/**
 * 将 HTML 转换为 Markdown
 * @param html HTML 字符串
 * @returns Markdown 格式内容
 */
export function htmlToPlainText(html: string): string {
  // 1. 创建临时 DOM 元素
  const temp = document.createElement('div');
  temp.innerHTML = html;
  
  // 2. 移除不需要的元素
  const removeSelectors = ['script', 'style', 'noscript', 'svg', 'canvas', 'iframe', 'head', 'meta', 'link'];
  removeSelectors.forEach(sel => {
    temp.querySelectorAll(sel).forEach(el => el.remove());
  });
  
  // 3. 转换为 Markdown
  let markdown = convertNodeToMarkdown(temp);
  
  // 4. 清理多余空白
  markdown = markdown
    .replace(/\n{3,}/g, '\n\n')    // 多换行合并为两个
    .replace(/[ \t]+$/gm, '')      // 行尾空白
    .trim();
  
  // 5. 截断过长内容
  if (markdown.length > MAX_CONTENT_LENGTH) {
    markdown = markdown.substring(0, MAX_CONTENT_LENGTH) + '\n\n...[内容已截断]';
  }
  
  return markdown;
}

/**
 * 递归转换 DOM 节点为 Markdown
 */
function convertNodeToMarkdown(node: Node): string {
  // 文本节点
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    // 清理多余空白但保留单个空格
    return text.replace(/\s+/g, ' ');
  }
  
  // 非元素节点
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }
  
  const el = node as Element;
  const tagName = el.tagName.toLowerCase();
  
  // 获取子节点内容
  const childContent = Array.from(el.childNodes)
    .map(child => convertNodeToMarkdown(child))
    .join('');
  
  // 根据标签转换
  switch (tagName) {
    // 标题
    case 'h1':
      return `\n# ${childContent.trim()}\n`;
    case 'h2':
      return `\n## ${childContent.trim()}\n`;
    case 'h3':
      return `\n### ${childContent.trim()}\n`;
    case 'h4':
      return `\n#### ${childContent.trim()}\n`;
    case 'h5':
      return `\n##### ${childContent.trim()}\n`;
    case 'h6':
      return `\n###### ${childContent.trim()}\n`;
    
    // 段落和块级元素
    case 'p':
    case 'div':
    case 'article':
    case 'section':
    case 'main':
    case 'header':
    case 'footer':
    case 'aside':
    case 'nav':
      return `\n${childContent.trim()}\n`;
    
    // 粗体
    case 'strong':
    case 'b':
      return `**${childContent.trim()}**`;
    
    // 斜体
    case 'em':
    case 'i':
      return `*${childContent.trim()}*`;
    
    // 删除线
    case 's':
    case 'del':
    case 'strike':
      return `~~${childContent.trim()}~~`;
    
    // 代码
    case 'code':
      return `\`${childContent.trim()}\``;
    
    // 代码块
    case 'pre':
      return `\n\`\`\`\n${childContent.trim()}\n\`\`\`\n`;
    
    // 引用
    case 'blockquote':
      return `\n> ${childContent.trim().replace(/\n/g, '\n> ')}\n`;
    
    // 链接
    case 'a': {
      const href = el.getAttribute('href') || '';
      const text = childContent.trim() || href;
      return `[${text}](${href})`;
    }
    
    // 图片
    case 'img': {
      const src = el.getAttribute('src') || '';
      const alt = el.getAttribute('alt') || '';
      return `![${alt}](${src})`;
    }
    
    // 无序列表
    case 'ul':
      return `\n${childContent}\n`;
    
    // 有序列表
    case 'ol':
      return `\n${childContent}\n`;
    
    // 列表项
    case 'li': {
      const parent = el.parentElement;
      if (parent?.tagName.toLowerCase() === 'ol') {
        const index = Array.from(parent.children).indexOf(el) + 1;
        return `${index}. ${childContent.trim()}\n`;
      }
      return `- ${childContent.trim()}\n`;
    }
    
    // 换行
    case 'br':
      return '\n';
    
    // 水平线
    case 'hr':
      return '\n---\n';
    
    // 表格
    case 'table':
      return `\n${childContent}\n`;
    
    case 'thead':
    case 'tbody':
    case 'tfoot':
      return childContent;
    
    case 'tr': {
      const cells = Array.from(el.children)
        .map(cell => convertNodeToMarkdown(cell).trim())
        .join(' | ');
      // 检查是否是表头行
      const isHeader = el.parentElement?.tagName.toLowerCase() === 'thead' ||
                       el.querySelector('th') !== null;
      if (isHeader) {
        const separator = Array.from(el.children).map(() => '---').join(' | ');
        return `| ${cells} |\n| ${separator} |\n`;
      }
      return `| ${cells} |\n`;
    }
    
    case 'th':
    case 'td':
      return childContent.trim();
    
    // 其他元素，直接返回内容
    default:
      return childContent;
  }
}

/**
 * 计算字符串的哈希值 (djb2 算法)
 * @param str 输入字符串
 * @returns 哈希值字符串 (base36)
 */
export function hashString(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // 转为 32 位整数
  }
  return Math.abs(hash).toString(36);
}

/**
 * 获取页面纯文本内容和哈希
 * @returns { textContent, contentId }
 */
export function getPageTextContent(): { textContent: string; contentId: string } {
  const html = document.body?.innerHTML || '';
  const textContent = htmlToPlainText(html);
  const contentId = hashString(textContent);
  return { textContent, contentId };
}
