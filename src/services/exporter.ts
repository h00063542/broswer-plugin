/**
 * 导出服务
 * 将录制数据导出为各种格式
 */

import type { RecordingSession } from '@/models/session';
import type { ActionRecord, InputData, ScrollData, NavigateData, UploadData, AssertionData, KeyData, DragData } from '@/models/action-record';
import type { ExportFormat } from '@/types/action-types';
import { formatDateTime } from '@/utils/helpers';
import type { PageContentData } from './storage';

/** 导出选项 */
export interface ExportOptions {
  /** 是否包含注释 */
  includeComments: boolean;
  /** 是否使用 TypeScript */
  useTypeScript: boolean;
  /** 缩进字符 */
  indent: string;
}

/** 默认导出选项 */
const DEFAULT_OPTIONS: ExportOptions = {
  includeComments: true,
  useTypeScript: true,
  indent: '  ',
};

/**
 * 导出服务类
 */
export class ExporterService {
  /**
   * 导出会话
   */
  export(
    session: RecordingSession,
    format: ExportFormat,
    options: Partial<ExportOptions> = {},
    pageContents?: Record<string, PageContentData>
  ): { content: string; filename: string } {
    const opts = { ...DEFAULT_OPTIONS, ...options };

    switch (format) {
      case 'json':
        return this.exportJson(session, pageContents);
      case 'playwright':
        return this.exportPlaywright(session, opts);
      case 'puppeteer':
        return this.exportPuppeteer(session, opts);
      default:
        throw new Error(`不支持的导出格式: ${format}`);
    }
  }

  /**
   * 导出为 JSON
   */
  private exportJson(
    session: RecordingSession,
    pageContents?: Record<string, PageContentData>
  ): { content: string; filename: string } {
    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      session: {
        ...session,
      },
      pageContents: pageContents || {},
    };

    const timestamp = new Date().toISOString().slice(0, 10);
    return {
      content: JSON.stringify(exportData, null, 2),
      filename: `录制_${timestamp}.json`,
    };
  }

  /**
   * 导出为 Playwright 脚本
   */
  private exportPlaywright(
    session: RecordingSession,
    options: ExportOptions
  ): { content: string; filename: string } {
    const { includeComments, useTypeScript, indent } = options;
    const lines: string[] = [];

    // 文件头
    if (includeComments) {
      lines.push('/**');
      lines.push(` * 浏览器行为记录器 - Playwright 测试脚本`);
      lines.push(` * 会话名称: ${session.name}`);
      lines.push(` * 导出时间: ${formatDateTime(Date.now())}`);
      lines.push(` * 起始 URL: ${session.startUrl}`);
      lines.push(` * 记录数量: ${session.recordCount} 条`);
      lines.push(' */');
      lines.push('');
    }

    // 导入语句
    if (useTypeScript) {
      lines.push(`import { test, expect } from '@playwright/test';`);
    } else {
      lines.push(`const { test, expect } = require('@playwright/test');`);
    }
    lines.push('');

    // 测试用例
    lines.push(`test('${this.escapeString(session.name)}', async ({ page }) => {`);

    // 导航到起始页面
    if (includeComments) {
      lines.push(`${indent}// 打开起始页面`);
    }
    lines.push(`${indent}await page.goto('${session.startUrl}');`);
    lines.push('');

    // 生成操作代码
    for (const record of session.records) {
      const code = this.recordToPlaywright(record, indent, includeComments);
      if (code) {
        lines.push(code);
      }
    }

    lines.push('});');

    const ext = useTypeScript ? 'spec.ts' : 'spec.js';
    const timestamp = new Date().toISOString().slice(0, 10);
    return {
      content: lines.join('\n'),
      filename: `test_${timestamp}.${ext}`,
    };
  }

  /**
   * 将单条记录转换为 Playwright 代码
   */
  private recordToPlaywright(
    record: ActionRecord,
    indent: string,
    includeComments: boolean
  ): string {
    const lines: string[] = [];
    const selector = this.getBestSelector(record);

    switch (record.type) {
      case 'click': {
        if (includeComments) {
          lines.push(`${indent}// 点击: ${record.element?.tagName || '元素'}`);
        }
        if (selector) {
          lines.push(`${indent}await page.click('${this.escapeSelector(selector)}');`);
        }
        break;
      }

      case 'dblclick': {
        if (includeComments) {
          lines.push(`${indent}// 双击: ${record.element?.tagName || '元素'}`);
        }
        if (selector) {
          lines.push(`${indent}await page.dblclick('${this.escapeSelector(selector)}');`);
        }
        break;
      }

      case 'input': {
        const data = record.data as InputData;
        if (includeComments) {
          lines.push(`${indent}// 输入文本`);
        }
        if (selector && data.value !== undefined) {
          lines.push(`${indent}await page.fill('${this.escapeSelector(selector)}', '${this.escapeString(data.value)}');`);
        }
        break;
      }

      case 'change': {
        const data = record.data as Record<string, unknown>;
        if (data.selectType) {
          // 下拉框选择
          if (includeComments) {
            lines.push(`${indent}// 选择下拉选项`);
          }
          if (selector) {
            lines.push(`${indent}await page.selectOption('${this.escapeSelector(selector)}', '${this.escapeString(String(data.value))}');`);
          }
        } else if (data.inputType === 'checkbox' || data.inputType === 'radio') {
          // 复选框/单选框
          if (includeComments) {
            lines.push(`${indent}// ${data.checked ? '选中' : '取消选中'}`);
          }
          if (selector) {
            if (data.checked) {
              lines.push(`${indent}await page.check('${this.escapeSelector(selector)}');`);
            } else {
              lines.push(`${indent}await page.uncheck('${this.escapeSelector(selector)}');`);
            }
          }
        }
        break;
      }

      case 'scroll': {
        const data = record.data as ScrollData;
        if (includeComments) {
          lines.push(`${indent}// 滚动页面 (${data.direction} ${data.distance}px)`);
        }
        lines.push(`${indent}await page.evaluate(() => window.scrollTo(${data.scrollLeft}, ${data.scrollTop}));`);
        break;
      }

      case 'navigate': {
        const data = record.data as NavigateData;
        if (includeComments) {
          lines.push(`${indent}// 导航到页面`);
        }
        lines.push(`${indent}await page.goto('${data.url}');`);
        break;
      }

      case 'upload': {
        const data = record.data as UploadData;
        if (includeComments) {
          lines.push(`${indent}// 上传文件: ${data.fileNames.join(', ')}`);
        }
        if (selector) {
          lines.push(`${indent}// TODO: 请替换为实际文件路径`);
          lines.push(`${indent}await page.setInputFiles('${this.escapeSelector(selector)}', [${data.fileNames.map(f => `'./${f}'`).join(', ')}]);`);
        }
        break;
      }

      case 'keydown': {
        const data = record.data as KeyData;
        if (includeComments) {
          lines.push(`${indent}// 按键: ${this.formatKeyCombo(data)}`);
        }
        lines.push(`${indent}await page.keyboard.press('${this.formatPlaywrightKey(data)}');`);
        break;
      }

      case 'drag': {
        const data = record.data as DragData;
        if (includeComments) {
          lines.push(`${indent}// 拖拽操作`);
        }
        if (selector && data.targetElement) {
          const targetSelector = data.targetElement.selectors?.[0]?.value;
          if (targetSelector) {
            lines.push(`${indent}await page.dragAndDrop('${this.escapeSelector(selector)}', '${this.escapeSelector(targetSelector)}');`);
          }
        }
        break;
      }

      case 'submit': {
        if (includeComments) {
          lines.push(`${indent}// 提交表单`);
        }
        // Playwright 中通常通过点击提交按钮
        lines.push(`${indent}// 表单提交 - 通常通过点击提交按钮实现`);
        break;
      }

      case 'assertion': {
        const data = record.data as AssertionData;
        lines.push(this.assertionToPlaywright(data, selector, indent, includeComments));
        break;
      }

      case 'hover': {
        if (includeComments) {
          lines.push(`${indent}// 鼠标悬停`);
        }
        if (selector) {
          lines.push(`${indent}await page.hover('${this.escapeSelector(selector)}');`);
        }
        break;
      }

      default:
        if (includeComments) {
          lines.push(`${indent}// 未知操作类型: ${record.type}`);
        }
    }

    if (lines.length > 0) {
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * 将断言转换为 Playwright 代码
   */
  private assertionToPlaywright(
    data: AssertionData,
    selector: string,
    indent: string,
    includeComments: boolean
  ): string {
    const lines: string[] = [];

    if (includeComments && data.description) {
      lines.push(`${indent}// ✅ ${data.description}`);
    }

    const locator = selector ? `page.locator('${this.escapeSelector(selector)}')` : 'page';

    switch (data.assertionType) {
      case 'exists':
        lines.push(`${indent}await expect(${locator}).toBeAttached();`);
        break;

      case 'visible':
        lines.push(`${indent}await expect(${locator}).toBeVisible();`);
        break;

      case 'text':
        if (data.expectedValue) {
          lines.push(`${indent}await expect(${locator}).toContainText('${this.escapeString(data.expectedValue)}');`);
        }
        break;

      case 'attribute':
        if (data.attributeName && data.expectedValue) {
          lines.push(`${indent}await expect(${locator}).toHaveAttribute('${data.attributeName}', '${this.escapeString(data.expectedValue)}');`);
        }
        break;

      case 'url':
        if (data.expectedValue) {
          // 检查是否是正则表达式
          if (data.expectedValue.startsWith('/') && data.expectedValue.endsWith('/')) {
            lines.push(`${indent}await expect(page).toHaveURL(${data.expectedValue});`);
          } else {
            lines.push(`${indent}await expect(page).toHaveURL('${data.expectedValue}');`);
          }
        }
        break;
    }

    return lines.join('\n');
  }

  /**
   * 导出为 Puppeteer 脚本
   */
  private exportPuppeteer(
    session: RecordingSession,
    options: ExportOptions
  ): { content: string; filename: string } {
    const { includeComments, indent } = options;
    const lines: string[] = [];

    // 文件头
    if (includeComments) {
      lines.push('/**');
      lines.push(` * 浏览器行为记录器 - Puppeteer 测试脚本`);
      lines.push(` * 会话名称: ${session.name}`);
      lines.push(` * 导出时间: ${formatDateTime(Date.now())}`);
      lines.push(` * 起始 URL: ${session.startUrl}`);
      lines.push(` * 记录数量: ${session.recordCount} 条`);
      lines.push(' */');
      lines.push('');
    }

    // 导入和主函数
    lines.push(`const puppeteer = require('puppeteer');`);
    lines.push('');
    lines.push('(async () => {');
    lines.push(`${indent}const browser = await puppeteer.launch({`);
    lines.push(`${indent}${indent}headless: false,`);
    lines.push(`${indent}${indent}defaultViewport: { width: 1280, height: 720 }`);
    lines.push(`${indent}});`);
    lines.push(`${indent}const page = await browser.newPage();`);
    lines.push('');

    // 设置默认超时
    lines.push(`${indent}page.setDefaultTimeout(30000);`);
    lines.push('');

    // 导航到起始页面
    if (includeComments) {
      lines.push(`${indent}// 打开起始页面`);
    }
    lines.push(`${indent}await page.goto('${session.startUrl}', { waitUntil: 'networkidle2' });`);
    lines.push('');

    // 生成操作代码
    for (const record of session.records) {
      const code = this.recordToPuppeteer(record, indent, includeComments);
      if (code) {
        lines.push(code);
      }
    }

    // 关闭浏览器
    if (includeComments) {
      lines.push(`${indent}// 完成测试`);
    }
    lines.push(`${indent}console.log('测试完成');`);
    lines.push(`${indent}await browser.close();`);
    lines.push('})();');

    const timestamp = new Date().toISOString().slice(0, 10);
    return {
      content: lines.join('\n'),
      filename: `test_${timestamp}.js`,
    };
  }

  /**
   * 将单条记录转换为 Puppeteer 代码
   */
  private recordToPuppeteer(
    record: ActionRecord,
    indent: string,
    includeComments: boolean
  ): string {
    const lines: string[] = [];
    const selector = this.getBestSelector(record);

    switch (record.type) {
      case 'click': {
        if (includeComments) {
          lines.push(`${indent}// 点击: ${record.element?.tagName || '元素'}`);
        }
        if (selector) {
          lines.push(`${indent}await page.waitForSelector('${this.escapeSelector(selector)}');`);
          lines.push(`${indent}await page.click('${this.escapeSelector(selector)}');`);
        }
        break;
      }

      case 'dblclick': {
        if (includeComments) {
          lines.push(`${indent}// 双击: ${record.element?.tagName || '元素'}`);
        }
        if (selector) {
          lines.push(`${indent}await page.waitForSelector('${this.escapeSelector(selector)}');`);
          lines.push(`${indent}await page.click('${this.escapeSelector(selector)}', { clickCount: 2 });`);
        }
        break;
      }

      case 'input': {
        const data = record.data as InputData;
        if (includeComments) {
          lines.push(`${indent}// 输入文本`);
        }
        if (selector && data.value !== undefined) {
          lines.push(`${indent}await page.waitForSelector('${this.escapeSelector(selector)}');`);
          lines.push(`${indent}await page.click('${this.escapeSelector(selector)}', { clickCount: 3 });`);
          lines.push(`${indent}await page.type('${this.escapeSelector(selector)}', '${this.escapeString(data.value)}');`);
        }
        break;
      }

      case 'change': {
        const data = record.data as Record<string, unknown>;
        if (data.selectType) {
          if (includeComments) {
            lines.push(`${indent}// 选择下拉选项`);
          }
          if (selector) {
            lines.push(`${indent}await page.select('${this.escapeSelector(selector)}', '${this.escapeString(String(data.value))}');`);
          }
        } else if (data.inputType === 'checkbox') {
          if (includeComments) {
            lines.push(`${indent}// ${data.checked ? '选中' : '取消选中'}复选框`);
          }
          if (selector) {
            lines.push(`${indent}const checkbox = await page.waitForSelector('${this.escapeSelector(selector)}');`);
            lines.push(`${indent}const isChecked = await checkbox.evaluate(el => el.checked);`);
            lines.push(`${indent}if (isChecked !== ${data.checked}) await checkbox.click();`);
          }
        }
        break;
      }

      case 'scroll': {
        const data = record.data as ScrollData;
        if (includeComments) {
          lines.push(`${indent}// 滚动页面 (${data.direction} ${data.distance}px)`);
        }
        lines.push(`${indent}await page.evaluate(() => window.scrollTo(${data.scrollLeft}, ${data.scrollTop}));`);
        break;
      }

      case 'navigate': {
        const data = record.data as NavigateData;
        if (includeComments) {
          lines.push(`${indent}// 导航到页面`);
        }
        lines.push(`${indent}await page.goto('${data.url}', { waitUntil: 'networkidle2' });`);
        break;
      }

      case 'upload': {
        const data = record.data as UploadData;
        if (includeComments) {
          lines.push(`${indent}// 上传文件: ${data.fileNames.join(', ')}`);
        }
        if (selector) {
          lines.push(`${indent}// TODO: 请替换为实际文件路径`);
          lines.push(`${indent}const fileInput = await page.waitForSelector('${this.escapeSelector(selector)}');`);
          lines.push(`${indent}await fileInput.uploadFile(${data.fileNames.map(f => `'./${f}'`).join(', ')});`);
        }
        break;
      }

      case 'keydown': {
        const data = record.data as KeyData;
        if (includeComments) {
          lines.push(`${indent}// 按键: ${this.formatKeyCombo(data)}`);
        }
        lines.push(`${indent}await page.keyboard.press('${this.formatPuppeteerKey(data)}');`);
        break;
      }

      case 'assertion': {
        const data = record.data as AssertionData;
        lines.push(this.assertionToPuppeteer(data, selector, indent, includeComments));
        break;
      }

      case 'hover': {
        if (includeComments) {
          lines.push(`${indent}// 鼠标悬停`);
        }
        if (selector) {
          lines.push(`${indent}await page.hover('${this.escapeSelector(selector)}');`);
        }
        break;
      }

      default:
        if (includeComments) {
          lines.push(`${indent}// 未知操作类型: ${record.type}`);
        }
    }

    if (lines.length > 0) {
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * 将断言转换为 Puppeteer 代码
   */
  private assertionToPuppeteer(
    data: AssertionData,
    selector: string,
    indent: string,
    includeComments: boolean
  ): string {
    const lines: string[] = [];

    if (includeComments && data.description) {
      lines.push(`${indent}// ✅ ${data.description}`);
    }

    switch (data.assertionType) {
      case 'exists':
        if (selector) {
          lines.push(`${indent}await page.waitForSelector('${this.escapeSelector(selector)}');`);
          lines.push(`${indent}console.log('✓ 元素存在验证通过');`);
        }
        break;

      case 'visible':
        if (selector) {
          lines.push(`${indent}await page.waitForSelector('${this.escapeSelector(selector)}', { visible: true });`);
          lines.push(`${indent}console.log('✓ 元素可见验证通过');`);
        }
        break;

      case 'text':
        if (selector && data.expectedValue) {
          lines.push(`${indent}const textContent = await page.$eval('${this.escapeSelector(selector)}', el => el.textContent);`);
          lines.push(`${indent}if (!textContent.includes('${this.escapeString(data.expectedValue)}')) {`);
          lines.push(`${indent}${indent}throw new Error('文本内容不匹配: 期望包含 "${this.escapeString(data.expectedValue)}"');`);
          lines.push(`${indent}}`);
          lines.push(`${indent}console.log('✓ 文本内容验证通过');`);
        }
        break;

      case 'attribute':
        if (selector && data.attributeName && data.expectedValue) {
          lines.push(`${indent}const attrValue = await page.$eval('${this.escapeSelector(selector)}', el => el.getAttribute('${data.attributeName}'));`);
          lines.push(`${indent}if (attrValue !== '${this.escapeString(data.expectedValue)}') {`);
          lines.push(`${indent}${indent}throw new Error('属性值不匹配: 期望 ${data.attributeName}="${this.escapeString(data.expectedValue)}", 实际: ' + attrValue);`);
          lines.push(`${indent}}`);
          lines.push(`${indent}console.log('✓ 属性值验证通过');`);
        }
        break;

      case 'url':
        if (data.expectedValue) {
          lines.push(`${indent}const currentUrl = page.url();`);
          lines.push(`${indent}if (currentUrl !== '${data.expectedValue}') {`);
          lines.push(`${indent}${indent}throw new Error('URL 不匹配: 期望 "${data.expectedValue}", 实际: ' + currentUrl);`);
          lines.push(`${indent}}`);
          lines.push(`${indent}console.log('✓ URL 验证通过');`);
        }
        break;
    }

    return lines.join('\n');
  }

  /**
   * 获取最佳选择器
   */
  private getBestSelector(record: ActionRecord): string {
    if (!record.element?.selectors?.length) return '';
    
    // 过滤掉包含 :has-text 的选择器（Puppeteer 不支持）
    const validSelectors = record.element.selectors.filter(s => 
      !s.value.includes(':has-text') && s.type !== 'xpath'
    );
    
    return validSelectors[0]?.value || record.element.selectors[0]?.value || '';
  }

  /**
   * 转义选择器中的特殊字符
   */
  private escapeSelector(selector: string): string {
    return selector.replace(/'/g, "\\'");
  }

  /**
   * 转义字符串中的特殊字符
   */
  private escapeString(str: string): string {
    return str
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  }

  /**
   * 格式化按键组合（用于注释）
   */
  private formatKeyCombo(data: KeyData): string {
    const parts: string[] = [];
    if (data.modifiers?.ctrl) parts.push('Ctrl');
    if (data.modifiers?.alt) parts.push('Alt');
    if (data.modifiers?.shift) parts.push('Shift');
    if (data.modifiers?.meta) parts.push('Meta');
    parts.push(data.key);
    return parts.join('+');
  }

  /**
   * 格式化 Playwright 按键
   */
  private formatPlaywrightKey(data: KeyData): string {
    const parts: string[] = [];
    if (data.modifiers?.ctrl) parts.push('Control');
    if (data.modifiers?.alt) parts.push('Alt');
    if (data.modifiers?.shift) parts.push('Shift');
    if (data.modifiers?.meta) parts.push('Meta');
    parts.push(data.key);
    return parts.join('+');
  }

  /**
   * 格式化 Puppeteer 按键
   */
  private formatPuppeteerKey(data: KeyData): string {
    // Puppeteer 使用相同的格式
    return this.formatPlaywrightKey(data);
  }
}

// 创建单例实例
export const exporterService = new ExporterService();
