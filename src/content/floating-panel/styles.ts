/**
 * 悬浮面板样式
 * 使用 Shadow DOM 隔离的 CSS 样式
 * 明亮主题版本
 */

/**
 * 获取面板样式
 */
export function getPanelStyles(): string {
  return `
<style>
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  }

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  .panel {
    position: fixed;
    z-index: 2147483647;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    color: #0f172a;
    user-select: none;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
  }

  .panel.hidden {
    display: none !important;
  }

  .panel.minimized {
    border-radius: 50%;
    width: 48px !important;
    height: 48px !important;
  }

  .panel.minimized .panel-body,
  .panel.minimized .panel-header-text {
    display: none;
  }

  .panel.minimized .panel-header {
    padding: 12px;
    justify-content: center;
    cursor: pointer;
  }

  .panel.recording {
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2), 0 0 0 2px rgba(239, 68, 68, 0.3);
  }

  .panel.recording::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 2px;
    background: linear-gradient(135deg, #ef4444, #f97316);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    animation: pulse-border 2s infinite;
    pointer-events: none;
  }

  @keyframes pulse-border {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }

  .panel-header {
    position: relative;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    background: #f8fafc;
    cursor: move;
    border-bottom: 1px solid #e2e8f0;
  }

  .panel-logo {
    font-size: 18px;
    filter: drop-shadow(0 0 4px rgba(59, 130, 246, 0.3));
  }

  .panel-header-text {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .panel-title {
    font-size: 12px;
    font-weight: 600;
    color: #0f172a;
  }

  .status-badge {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 10px;
    font-weight: 500;
    background: #f1f5f9;
    color: #64748b;
  }

  .status-badge.recording {
    background: #fef2f2;
    color: #dc2626;
  }

  .status-badge.paused {
    background: #fffbeb;
    color: #d97706;
  }

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #94a3b8;
  }

  .status-badge.recording .status-dot {
    background: #ef4444;
    animation: blink 1s infinite;
  }

  .status-badge.paused .status-dot {
    background: #f59e0b;
  }

  .status-badge.offline {
    background: #fef2f2;
    color: #dc2626;
  }

  .status-badge.offline .status-dot {
    background: #ef4444;
  }

  @keyframes blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }

  .header-buttons {
    display: flex;
    gap: 4px;
  }

  .btn-header {
    position: relative;
    z-index: 10;
    width: 24px;
    height: 24px;
    border: none;
    background: #f1f5f9;
    color: #64748b;
    border-radius: 6px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    transition: all 0.2s;
  }

  .btn-header:hover {
    background: #e2e8f0;
    color: #0f172a;
  }

  .btn-close:hover {
    background: #fef2f2;
    color: #dc2626;
  }

  .panel-body {
    position: relative;
    z-index: 5;
    padding: 12px;
  }

  .controls {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
  }

  .btn {
    position: relative;
    z-index: 10;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px 12px;
    border: none;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }

  .btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .btn-icon {
    font-size: 14px;
  }

  .btn-record {
    background: linear-gradient(135deg, #3b82f6, #2563eb);
    color: white;
  }

  .btn-record:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
  }

  .btn-record.recording {
    background: linear-gradient(135deg, #ef4444, #f97316);
  }

  .btn-record.recording:hover:not(:disabled) {
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
  }

  .btn-secondary {
    background: #f1f5f9;
    color: #0f172a;
  }

  .btn-secondary:hover:not(:disabled) {
    background: #e2e8f0;
  }

  .btn-stop {
    background: #fef2f2;
    color: #dc2626;
  }

  .btn-stop:hover:not(:disabled) {
    background: #fee2e2;
  }

  .stats {
    display: flex;
    gap: 12px;
    padding: 8px 12px;
    background: #f1f5f9;
    border-radius: 8px;
  }

  .stat {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .stat-icon {
    font-size: 14px;
    opacity: 0.7;
  }

  .stat-value {
    font-size: 14px;
    font-weight: 600;
    font-family: 'JetBrains Mono', monospace;
    color: #3b82f6;
  }

  .stat-label {
    font-size: 11px;
    color: #64748b;
  }

  .hint {
    margin-top: 10px;
    padding: 6px 10px;
    background: #f1f5f9;
    border-radius: 6px;
    font-size: 11px;
    color: #64748b;
    text-align: center;
  }

  .hint-icon {
    margin-right: 4px;
  }
</style>
`;
}
