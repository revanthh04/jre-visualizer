// ═══════════════════════════════════════
// JRE Visualizer — Arrow Manager (SVG References)
// ═══════════════════════════════════════

export class ArrowManager {
  constructor(svgEl) {
    this.svg = svgEl;
    this.setupDefs();
  }

  setupDefs() {
    this.svg.innerHTML = `
      <defs>
        <marker id="arrowhead-object" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" class="arrow-marker" fill="#a855f7"/>
        </marker>
        <marker id="arrowhead-string" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" class="arrow-marker string-marker" fill="#f97316"/>
        </marker>
        <marker id="arrowhead-array" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" class="arrow-marker" fill="#8b5cf6"/>
        </marker>
      </defs>`;
  }

  render(references) {
    // Remove old arrows (keep defs)
    const defs = this.svg.querySelector('defs');
    this.svg.innerHTML = '';
    this.svg.appendChild(defs);

    if (!references || references.length === 0) return;

    // Update SVG size
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
      const rect = mainContent.getBoundingClientRect();
      this.svg.setAttribute('width', rect.width);
      this.svg.setAttribute('height', rect.height);
      this.svg.style.width = rect.width + 'px';
      this.svg.style.height = rect.height + 'px';
    }

    for (const ref of references) {
      this.drawArrow(ref);
    }
  }

  drawArrow(ref) {
    const fromEl = document.querySelector(`[data-frame-id="${ref.fromFrame}"] [data-ref="${ref.toHeapId}"]`);
    const toEl = document.querySelector(`[data-heap-id="${ref.toHeapId}"]`);

    if (!fromEl || !toEl) return;

    const mainContent = document.querySelector('.main-content');
    if (!mainContent) return;
    const containerRect = mainContent.getBoundingClientRect();

    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();

    const x1 = fromRect.right - containerRect.left + 4;
    const y1 = fromRect.top + fromRect.height / 2 - containerRect.top;
    const x2 = toRect.left - containerRect.left - 4;
    const y2 = toRect.top + toRect.height / 2 - containerRect.top;

    // Curved path
    const midX = (x1 + x2) / 2;
    const controlOffset = Math.min(Math.abs(x2 - x1) * 0.3, 80);

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const d = `M ${x1} ${y1} C ${x1 + controlOffset} ${y1}, ${x2 - controlOffset} ${y2}, ${x2} ${y2}`;
    path.setAttribute('d', d);

    const markerType = ref.type === 'string' ? 'string' : ref.type === 'array' ? 'array' : 'object';
    path.setAttribute('marker-end', `url(#arrowhead-${markerType})`);
    path.classList.add('ref-arrow', `${ref.type}-ref`, 'drawing');

    this.svg.appendChild(path);
  }

  clear() {
    const defs = this.svg.querySelector('defs');
    this.svg.innerHTML = '';
    if (defs) this.svg.appendChild(defs);
  }
}
