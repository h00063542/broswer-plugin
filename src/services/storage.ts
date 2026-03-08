/**
 * 存储服务
 * 封装 Chrome Storage API，管理会话和设置的持久化
 */

import type { RecordingSession } from '@/models/session';
import type { ActionRecord } from '@/models/action-record';
import type { ExportFormat } from '@/types/action-types';

/** 用户设置 */
export interface Settings {
  /** 是否捕获悬停事件 */
  captureHover: boolean;
  /** 是否自动保存 */
  autoSave: boolean;
  /** 自动保存间隔 (毫秒) */
  autoSaveInterval: number;
  /** 最大记录数量 */
  maxRecords: number;
  /** 默认导出格式 */
  defaultExportFormat: ExportFormat;
  /** 是否显示通知 */
  showNotifications: boolean;
  /** 界面语言 */
  language: 'zh-CN';
}

/** 默认设置 */
export const DEFAULT_SETTINGS: Settings = {
  captureHover: false,
  autoSave: true,
  autoSaveInterval: 5000,
  maxRecords: 1000,
  defaultExportFormat: 'json',
  showNotifications: true,
  language: 'zh-CN',
};

/** 存储键 */
const STORAGE_KEYS = {
  SESSION: 'session',
  SETTINGS: 'settings',
  PENDING: 'pending',
  LAST_SAVE: 'lastSave',
  PAGE_CONTENTS: 'pageContents',
} as const;

/** 页面内容接口 */
export interface PageContentData {
  id: string;
  textContent: string;
  url: string;
  title: string;
  timestamp?: number;
  timeFormatted?: string;
  charCount?: number;
}

/**
 * 存储服务类
 */
export class StorageService {
  private autoSaveTimer: ReturnType<typeof setInterval> | null = null;
  private pendingRecords: ActionRecord[] = [];
  private pageContentsCache: Map<string, PageContentData> = new Map();

  /**
   * 获取当前会话
   */
  async getSession(): Promise<RecordingSession | null> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.SESSION);
      return result[STORAGE_KEYS.SESSION] || null;
    } catch (error) {
      console.error('获取会话失败:', error);
      return null;
    }
  }

  /**
   * 保存会话
   */
  async saveSession(session: RecordingSession): Promise<boolean> {
    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.SESSION]: session,
        [STORAGE_KEYS.LAST_SAVE]: Date.now(),
      });
      return true;
    } catch (error) {
      console.error('保存会话失败:', error);
      return false;
    }
  }

  /**
   * 删除会话
   */
  async clearSession(): Promise<boolean> {
    try {
      await chrome.storage.local.remove([
        STORAGE_KEYS.SESSION,
        STORAGE_KEYS.PENDING,
      ]);
      this.pendingRecords = [];
      return true;
    } catch (error) {
      console.error('清除会话失败:', error);
      return false;
    }
  }

  /**
   * 获取设置
   */
  async getSettings(): Promise<Settings> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
      return { ...DEFAULT_SETTINGS, ...result[STORAGE_KEYS.SETTINGS] };
    } catch (error) {
      console.error('获取设置失败:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * 保存设置
   */
  async saveSettings(settings: Partial<Settings>): Promise<boolean> {
    try {
      const currentSettings = await this.getSettings();
      const newSettings = { ...currentSettings, ...settings };
      await chrome.storage.local.set({
        [STORAGE_KEYS.SETTINGS]: newSettings,
      });
      return true;
    } catch (error) {
      console.error('保存设置失败:', error);
      return false;
    }
  }

  /**
   * 添加记录到待保存队列
   */
  addPendingRecord(record: ActionRecord): void {
    this.pendingRecords.push(record);
  }

  /**
   * 刷新待保存记录到存储
   */
  async flushPendingRecords(): Promise<boolean> {
    if (this.pendingRecords.length === 0) {
      return true;
    }

    try {
      const session = await this.getSession();
      if (!session) {
        console.warn('没有活动会话，无法保存记录');
        return false;
      }

      const updatedSession: RecordingSession = {
        ...session,
        records: [...session.records, ...this.pendingRecords],
        recordCount: session.recordCount + this.pendingRecords.length,
        lastModified: Date.now(),
      };

      await this.saveSession(updatedSession);
      this.pendingRecords = [];
      return true;
    } catch (error) {
      console.error('刷新待保存记录失败:', error);
      return false;
    }
  }

  /**
   * 保存待保存记录到临时存储（防止丢失）
   */
  async savePendingToTemp(): Promise<boolean> {
    if (this.pendingRecords.length === 0) {
      return true;
    }

    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.PENDING]: this.pendingRecords,
      });
      return true;
    } catch (error) {
      console.error('保存临时记录失败:', error);
      return false;
    }
  }

  /**
   * 恢复临时存储的记录
   */
  async recoverPendingRecords(): Promise<ActionRecord[]> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.PENDING);
      return result[STORAGE_KEYS.PENDING] || [];
    } catch (error) {
      console.error('恢复临时记录失败:', error);
      return [];
    }
  }

  /**
   * 启动自动保存
   */
  startAutoSave(interval: number = DEFAULT_SETTINGS.autoSaveInterval): void {
    this.stopAutoSave();
    this.autoSaveTimer = setInterval(async () => {
      await this.flushPendingRecords();
    }, interval);
  }

  /**
   * 停止自动保存
   */
  stopAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  /**
   * 获取待保存记录数量
   */
  getPendingCount(): number {
    return this.pendingRecords.length;
  }

  /**
   * 获取存储使用情况
   */
  async getStorageUsage(): Promise<{
    bytesInUse: number;
    quota: number;
    percentUsed: number;
  }> {
    try {
      const bytesInUse = await chrome.storage.local.getBytesInUse();
      // chrome.storage.local 默认配额为 10MB，UNLIMITED 权限下无限制
      const quota = 10 * 1024 * 1024; // 10MB
      return {
        bytesInUse,
        quota,
        percentUsed: (bytesInUse / quota) * 100,
      };
    } catch (error) {
      console.error('获取存储使用情况失败:', error);
      return {
        bytesInUse: 0,
        quota: 10 * 1024 * 1024,
        percentUsed: 0,
      };
    }
  }

  /**
   * 检查是否接近存储限制
   */
  async isNearStorageLimit(threshold = 80): Promise<boolean> {
    const usage = await this.getStorageUsage();
    return usage.percentUsed >= threshold;
  }

  /**
   * 导出会话为 JSON
   */
  async exportSessionAsJson(): Promise<string> {
    const session = await this.getSession();
    if (!session) {
      throw new Error('没有可导出的会话');
    }

    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      session,
      exportSettings: {
        includeMetadata: true,
        includeTimestamps: true,
      },
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * 保存页面内容（去重）
   */
  async savePageContent(content: PageContentData): Promise<boolean> {
    try {
      // 检查缓存中是否已存在
      if (this.pageContentsCache.has(content.id)) {
        return true; // 已存在，无需重复存储
      }

      // 添加时间戳、可读时间和字符数
      const now = content.timestamp || Date.now();
      const contentWithMeta: PageContentData = {
        ...content,
        timestamp: now,
        timeFormatted: new Date(now).toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        charCount: content.textContent.length,
      };

      // 添加到缓存
      this.pageContentsCache.set(content.id, contentWithMeta);

      // 获取现有存储的页面内容
      const result = await chrome.storage.local.get(STORAGE_KEYS.PAGE_CONTENTS);
      const existingContents: Record<string, PageContentData> = result[STORAGE_KEYS.PAGE_CONTENTS] || {};

      // 检查存储中是否已存在
      if (existingContents[content.id]) {
        return true;
      }

      // 添加新内容并保存
      existingContents[content.id] = contentWithMeta;
      await chrome.storage.local.set({
        [STORAGE_KEYS.PAGE_CONTENTS]: existingContents,
      });

      return true;
    } catch (error) {
      console.error('保存页面内容失败:', error);
      return false;
    }
  }

  /**
   * 获取所有页面内容
   */
  async getPageContents(): Promise<Record<string, PageContentData>> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.PAGE_CONTENTS);
      return result[STORAGE_KEYS.PAGE_CONTENTS] || {};
    } catch (error) {
      console.error('获取页面内容失败:', error);
      return {};
    }
  }

  /**
   * 获取单个页面内容
   */
  async getPageContent(id: string): Promise<PageContentData | null> {
    // 先检查缓存
    if (this.pageContentsCache.has(id)) {
      return this.pageContentsCache.get(id) || null;
    }

    // 从存储获取
    const contents = await this.getPageContents();
    return contents[id] || null;
  }

  /**
   * 清除所有页面内容
   */
  async clearPageContents(): Promise<boolean> {
    try {
      this.pageContentsCache.clear();
      await chrome.storage.local.remove(STORAGE_KEYS.PAGE_CONTENTS);
      return true;
    } catch (error) {
      console.error('清除页面内容失败:', error);
      return false;
    }
  }
}

// 创建单例实例
export const storageService = new StorageService();

