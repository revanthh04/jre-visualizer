// ═══════════════════════════════════════
// JRE Visualizer — Console Panel UI
// ═══════════════════════════════════════

export class ConsolePanel {
  constructor(containerEl) {
    this.container = containerEl;
    this.outputEl = null;
    this.init();
  }

  init() {
    this.container.innerHTML = `
      <div class="console-container">
        <div class="console-header">
          <div class="console-header-title">
            <span class="console-dot"></span>
            Output Console
          </div>
          <button class="console-clear-btn" id="consoleClearBtn">Clear</button>
        </div>
        <div class="console-output" id="consoleOutput">
          <div class="console-empty">Output will appear here when you run code...</div>
        </div>
      </div>`;

    this.outputEl = this.container.querySelector('#consoleOutput');
    this.container.querySelector('#consoleClearBtn').addEventListener('click', () => this.clear());
  }

  render(consoleLines) {
    if (!consoleLines || consoleLines.length === 0) {
      this.outputEl.innerHTML = '<div class="console-empty">No output yet</div>';
      return;
    }

    let html = '';
    for (const line of consoleLines) {
      const isError = line.startsWith('Error:') || line.startsWith('Runtime Error:');
      html += `<div class="console-line${isError ? ' error' : ''}">${this.escapeHtml(line)}</div>`;
    }
    this.outputEl.innerHTML = html;
    this.outputEl.scrollTop = this.outputEl.scrollHeight;
  }

  clear() {
    this.outputEl.innerHTML = '<div class="console-empty">Output will appear here when you run code...</div>';
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}
