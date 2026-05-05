// ═══════════════════════════════════════
// JRE Visualizer — Controls UI
// ═══════════════════════════════════════

export class Controls {
  constructor(opts) {
    this.onRun = opts.onRun;
    this.onNext = opts.onNext;
    this.onPrev = opts.onPrev;
    this.onReset = opts.onReset;
    this.onExampleChange = opts.onExampleChange;
    this.onAutoPlay = opts.onAutoPlay;
    this.onSpeedChange = opts.onSpeedChange;

    this.isPlaying = false;
    this.speed = 500;

    this.setupListeners();
    this.setupKeyboard();
  }

  setupListeners() {
    document.getElementById('btnRun').addEventListener('click', () => this.onRun());
    document.getElementById('btnNext').addEventListener('click', () => this.onNext());
    document.getElementById('btnPrev').addEventListener('click', () => this.onPrev());
    document.getElementById('btnReset').addEventListener('click', () => this.onReset());

    const autoPlayBtn = document.getElementById('btnAutoPlay');
    autoPlayBtn.addEventListener('click', () => {
      this.isPlaying = !this.isPlaying;
      autoPlayBtn.classList.toggle('playing', this.isPlaying);
      autoPlayBtn.querySelector('.btn-icon').textContent = this.isPlaying ? '⏹' : '▶▶';
      autoPlayBtn.querySelector('.btn-text').textContent = this.isPlaying ? 'Stop' : 'Auto';
      this.onAutoPlay(this.isPlaying);
    });

    const speedSlider = document.getElementById('speedSlider');
    const speedLabel = document.getElementById('speedLabel');
    speedSlider.addEventListener('input', (e) => {
      this.speed = parseInt(e.target.value);
      speedLabel.textContent = `${this.speed}ms`;
      this.onSpeedChange(this.speed);
    });

    const exampleSelect = document.getElementById('exampleSelect');
    exampleSelect.addEventListener('change', (e) => {
      if (e.target.value) this.onExampleChange(e.target.value);
    });
  }

  setupKeyboard() {
    document.addEventListener('keydown', (e) => {
      // Don't interfere with editor
      if (e.target.closest('.monaco-editor')) return;

      switch (e.key) {
        case 'ArrowRight':
        case ' ':
          e.preventDefault();
          this.onNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.onPrev();
          break;
        case 'r':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            this.onRun();
          }
          break;
        case 'Escape':
          e.preventDefault();
          this.onReset();
          break;
      }
    });
  }

  updateStepCounter(current, total) {
    const el = document.getElementById('stepCounter');
    if (el) {
      el.innerHTML = `Step <span class="current-step">${current}</span> of ${total}`;
    }
  }

  updateStatus(status) {
    const dot = document.getElementById('statusDot');
    const text = document.getElementById('statusText');
    if (dot) {
      dot.className = `status-dot ${status}`;
    }
    if (text) {
      const labels = { ready: 'Ready', running: 'Running', paused: 'Paused', completed: 'Completed', error: 'Error' };
      text.textContent = labels[status] || status;
    }
  }

  setButtonStates(opts) {
    const btnRun = document.getElementById('btnRun');
    const btnNext = document.getElementById('btnNext');
    const btnPrev = document.getElementById('btnPrev');
    const btnReset = document.getElementById('btnReset');
    const btnAutoPlay = document.getElementById('btnAutoPlay');

    if (btnRun) btnRun.disabled = !!opts.runDisabled;
    if (btnNext) btnNext.disabled = !!opts.nextDisabled;
    if (btnPrev) btnPrev.disabled = !!opts.prevDisabled;
    if (btnReset) btnReset.disabled = !!opts.resetDisabled;
    if (btnAutoPlay) btnAutoPlay.disabled = !!opts.autoPlayDisabled;
  }

  stopAutoPlay() {
    this.isPlaying = false;
    const btn = document.getElementById('btnAutoPlay');
    if (btn) {
      btn.classList.remove('playing');
      btn.querySelector('.btn-icon').textContent = '▶▶';
      btn.querySelector('.btn-text').textContent = 'Auto';
    }
  }
}
