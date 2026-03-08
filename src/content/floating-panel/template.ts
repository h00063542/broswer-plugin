/**
 * 悬浮面板 HTML 模板
 */

/**
 * 获取面板模板
 */
export function getPanelTemplate(): string {
  return `
<div class="panel" id="floatingPanel">
  <div class="panel-header" id="panelHeader">
    <span class="panel-logo">🎬</span>
    <div class="panel-header-text">
      <span class="panel-title">行为记录器</span>
      <div class="status-badge" id="statusBadge">
        <span class="status-dot"></span>
        <span id="statusText">就绪</span>
      </div>
    </div>
    <div class="header-buttons">
      <button class="btn-header btn-minimize" id="btnMinimize" title="最小化">−</button>
      <button class="btn-header btn-close" id="btnClose" title="隐藏 (Ctrl+Shift+R)">✕</button>
    </div>
  </div>
  <div class="panel-body">
    <div class="controls">
      <button class="btn btn-record" id="btnRecord">
        <span class="btn-icon">⏺</span>
        <span id="btnRecordText">开始</span>
      </button>
      <button class="btn btn-secondary" id="btnPause" disabled title="暂停">
        <span class="btn-icon">⏸</span>
      </button>
      <button class="btn btn-stop" id="btnStop" disabled title="停止">
        <span class="btn-icon">⏹</span>
      </button>
    </div>
    <div class="stats">
      <div class="stat">
        <span class="stat-icon">📝</span>
        <span class="stat-value" id="recordCount">0</span>
        <span class="stat-label">条记录</span>
      </div>
    </div>
    <div class="hint">
      <span class="hint-icon">💡</span>
      右键添加断言 | Ctrl+Shift+R 显示/隐藏
    </div>
  </div>
</div>
`;
}

