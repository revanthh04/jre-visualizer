// ═══════════════════════════════════════
// JRE Visualizer — Stack Panel UI
// ═══════════════════════════════════════

export class StackPanel {
  constructor(containerEl) {
    this.container = containerEl;
    this.previousFrameIds = new Set();
  }

  render(stackSnapshot, previousStack) {
    if (!stackSnapshot || stackSnapshot.length === 0) {
      this.container.innerHTML = `
        <div class="stack-empty">
          <div class="stack-empty-icon">📦</div>
          <div class="stack-empty-text">No stack frames<br><span style="font-size:0.7rem;color:var(--text-muted)">Click Run to start execution</span></div>
        </div>`;
      this.previousFrameIds = new Set();
      return;
    }

    const prevIds = this.previousFrameIds;
    const currentIds = new Set(stackSnapshot.map(f => f.id));
    const newIds = new Set([...currentIds].filter(id => !prevIds.has(id)));

    let html = '<div class="stack-direction">↑ Top of Stack</div>';

    // Render frames top to bottom (last = top)
    for (let i = stackSnapshot.length - 1; i >= 0; i--) {
      const frame = stackSnapshot[i];
      const isActive = i === stackSnapshot.length - 1;
      const isNew = newIds.has(frame.id);

      html += this.renderFrame(frame, isActive, isNew);
    }

    html += '<div class="stack-direction">↓ Bottom of Stack</div>';
    this.container.innerHTML = html;
    this.previousFrameIds = currentIds;
  }

  renderFrame(frame, isActive, isNew) {
    const activeClass = isActive ? 'active' : '';
    const animClass = isNew ? '' : 'style="animation:none"';

    let varsHtml = '';
    const vars = frame.variables || {};
    const varKeys = Object.keys(vars);

    if (varKeys.length === 0) {
      varsHtml = '<div class="frame-var"><span class="var-name" style="color:var(--text-muted);font-style:italic">no variables</span></div>';
    } else {
      for (const name of varKeys) {
        const info = vars[name];
        const isRef = typeof info.value === 'string' &&
          (info.value.startsWith('obj_') || info.value.startsWith('arr_') || info.value.startsWith('str_'));
        const isNull = info.value === null;

        let valueClass = 'var-value';
        let displayVal = this.formatValue(info.value);

        if (isNull) {
          valueClass += ' null-ref';
          displayVal = 'null';
        } else if (isRef) {
          valueClass += ' ref';
          displayVal = info.value;
        }

        varsHtml += `
          <div class="frame-var">
            <span>
              <span class="var-name">${this.escapeHtml(name)}</span>
              <span class="var-type">${this.escapeHtml(info.type)}</span>
            </span>
            <span class="${valueClass}" data-ref="${isRef ? info.value : ''}">${this.escapeHtml(String(displayVal))}</span>
          </div>`;
      }
    }

    return `
      <div class="stack-frame ${activeClass}" data-frame-id="${frame.id}" ${animClass}>
        <div class="frame-header">
          <span class="frame-method-name">${this.escapeHtml(frame.methodName)}</span>
          <span class="frame-badge">${frame.isStatic ? 'static' : frame.className}</span>
        </div>
        <div class="frame-variables">${varsHtml}</div>
      </div>`;
  }

  formatValue(val) {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (typeof val === 'string' && (val.startsWith('obj_') || val.startsWith('arr_') || val.startsWith('str_'))) {
      return val;
    }
    return val;
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}
