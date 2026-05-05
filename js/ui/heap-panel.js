// ═══════════════════════════════════════
// JRE Visualizer — Heap Panel UI
// ═══════════════════════════════════════

export class HeapPanel {
  constructor(containerEl) {
    this.container = containerEl;
  }

  render(heapSnapshot) {
    if (!heapSnapshot) {
      this.container.innerHTML = this.emptyState();
      return;
    }

    let html = '';

    // Heap Objects Section
    html += '<div class="memory-section">';
    html += '<div class="memory-section-header heap-header"><span class="section-dot heap-dot"></span> Heap Memory</div>';

    const nonStringObjects = heapSnapshot.objects.filter(o => o.className !== 'String');
    const stringObjects = heapSnapshot.objects.filter(o => o.className === 'String');

    if (nonStringObjects.length === 0 && heapSnapshot.arrays.length === 0) {
      html += '<div class="heap-empty">No objects allocated yet</div>';
    } else {
      for (const obj of nonStringObjects) {
        html += this.renderObject(obj);
      }
      for (const arr of heapSnapshot.arrays) {
        html += this.renderArray(arr);
      }
    }
    html += '</div>';

    // String Pool Section
    html += '<div class="memory-section">';
    html += '<div class="memory-section-header pool-header"><span class="section-dot pool-dot"></span> String Pool</div>';
    const poolEntries = Object.keys(heapSnapshot.stringPool || {});
    if (poolEntries.length === 0) {
      html += '<div class="heap-empty">No strings in pool</div>';
    } else {
      html += '<div class="string-pool-area"><div class="string-pool-entries">';
      for (const literal of poolEntries) {
        const id = heapSnapshot.stringPool[literal];
        html += `<span class="string-entry" data-heap-id="${id}">${this.escapeHtml(literal)}</span>`;
      }
      html += '</div></div>';
    }

    // Non-pooled strings (created with new String())
    const pooledIds = new Set(Object.values(heapSnapshot.stringPool || {}));
    const newStrings = stringObjects.filter(s => !pooledIds.has(s.id));
    if (newStrings.length > 0) {
      for (const s of newStrings) {
        html += this.renderObject(s);
      }
    }
    html += '</div>';

    this.container.innerHTML = html;
  }

  renderObject(obj) {
    const gcClass = obj.gcEligible ? 'gc-eligible' : '';
    const fields = Object.entries(obj.fields);

    let fieldsHtml = '';
    if (fields.length === 0) {
      fieldsHtml = '<div class="heap-field"><span class="field-name" style="color:var(--text-muted);font-style:italic">no fields</span></div>';
    } else {
      for (const [name, info] of fields) {
        const isRef = typeof info.value === 'string' &&
          (info.value.startsWith('obj_') || info.value.startsWith('arr_') || info.value.startsWith('str_'));
        fieldsHtml += `
          <div class="heap-field">
            <span class="field-name">${this.escapeHtml(name)}</span>
            <span class="field-value${isRef ? ' ref' : ''}">${this.escapeHtml(this.formatValue(info.value))}</span>
          </div>`;
      }
    }

    return `
      <div class="heap-object ${gcClass}" data-heap-id="${obj.id}">
        <div class="heap-object-header">
          <span class="heap-class-name">${this.escapeHtml(obj.className)}</span>
          <span class="heap-object-id">${obj.id}${obj.gcEligible ? ' <span class="gc-badge">GC</span>' : ''}</span>
        </div>
        <div class="heap-fields">${fieldsHtml}</div>
      </div>`;
  }

  renderArray(arr) {
    const gcClass = arr.gcEligible ? 'gc-eligible' : '';
    let cellsHtml = '';
    for (let i = 0; i < arr.elements.length; i++) {
      cellsHtml += `
        <div class="array-cell">
          <span class="array-index">[${i}]</span>
          <span class="array-value">${this.escapeHtml(this.formatValue(arr.elements[i]))}</span>
        </div>`;
    }

    return `
      <div class="heap-array ${gcClass}" data-heap-id="${arr.id}">
        <div class="heap-array-header">
          <span class="heap-class-name">${this.escapeHtml(arr.elementType)}[${arr.elements.length}]</span>
          <span class="heap-object-id">${arr.id}</span>
        </div>
        <div class="array-cells">${cellsHtml}</div>
      </div>`;
  }

  formatValue(val) {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (typeof val === 'string' && (val.startsWith('obj_') || val.startsWith('arr_') || val.startsWith('str_'))) return val;
    return String(val);
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  emptyState() {
    return `
      <div class="memory-section">
        <div class="memory-section-header heap-header"><span class="section-dot heap-dot"></span> Heap Memory</div>
        <div class="heap-empty">No objects allocated yet</div>
      </div>
      <div class="memory-section">
        <div class="memory-section-header pool-header"><span class="section-dot pool-dot"></span> String Pool</div>
        <div class="heap-empty">No strings in pool</div>
      </div>`;
  }
}
