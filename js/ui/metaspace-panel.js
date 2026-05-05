// ═══════════════════════════════════════
// JRE Visualizer — Metaspace Panel UI
// ═══════════════════════════════════════

export class MetaspacePanel {
  constructor(containerEl) {
    this.container = containerEl;
  }

  render(metaspaceSnapshot) {
    if (!metaspaceSnapshot || Object.keys(metaspaceSnapshot).length === 0) {
      this.container.innerHTML = `
        <div class="memory-section">
          <div class="memory-section-header meta-header"><span class="section-dot meta-dot"></span> Metaspace</div>
          <div class="meta-empty">No classes loaded</div>
        </div>`;
      return;
    }

    let html = '<div class="memory-section">';
    html += '<div class="memory-section-header meta-header"><span class="section-dot meta-dot"></span> Metaspace</div>';

    for (const [name, meta] of Object.entries(metaspaceSnapshot)) {
      html += this.renderClass(meta);
    }

    html += '</div>';
    this.container.innerHTML = html;
  }

  renderClass(meta) {
    let contentHtml = '';

    // Static fields
    const staticFields = Object.entries(meta.staticFields || {});
    if (staticFields.length > 0) {
      contentHtml += '<div class="meta-section-label">Static Fields</div>';
      for (const [name, info] of staticFields) {
        contentHtml += `
          <div class="meta-field">
            <span class="meta-field-name">static ${this.escapeHtml(info.type)} ${this.escapeHtml(name)}</span>
            <span class="meta-field-value">${this.escapeHtml(this.formatValue(info.value))}</span>
          </div>`;
      }
    }

    // Methods
    const methods = meta.methods || [];
    if (methods.length > 0) {
      contentHtml += '<div class="meta-section-label">Methods</div>';
      for (const m of methods) {
        const prefix = m.isStatic ? 'static ' : '';
        contentHtml += `<div class="meta-method">${prefix}${this.escapeHtml(m.returnType)} ${this.escapeHtml(m.name)}(${this.escapeHtml(m.params)})</div>`;
      }
    }

    if (!contentHtml) {
      contentHtml = '<div class="meta-field"><span class="meta-field-name" style="color:var(--text-muted)">class metadata loaded</span></div>';
    }

    return `
      <div class="metaspace-class" data-class-name="${meta.name}">
        <div class="metaspace-class-header">
          <span class="meta-class-name">${this.escapeHtml(meta.name)}</span>
          <span class="meta-badge">class</span>
        </div>
        <div class="metaspace-content">${contentHtml}</div>
      </div>`;
  }

  formatValue(val) {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    return String(val);
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }
}
