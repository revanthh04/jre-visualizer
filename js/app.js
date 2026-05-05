// ═══════════════════════════════════════
// JRE Visualizer — Main Application
// ═══════════════════════════════════════

import { Tokenizer } from './parser/tokenizer.js';
import { Parser } from './parser/parser.js';
import { Interpreter } from './interpreter/interpreter.js';
import { StateManager } from './state/state-manager.js';
import { EditorPanel } from './ui/editor-panel.js';
import { StackPanel } from './ui/stack-panel.js';
import { HeapPanel } from './ui/heap-panel.js';
import { MetaspacePanel } from './ui/metaspace-panel.js';
import { ConsolePanel } from './ui/console-panel.js';
import { ArrowManager } from './ui/arrow-manager.js';
import { Controls } from './ui/controls.js';
import { EXAMPLES } from './examples/examples.js';

class JREVisualizer {
  constructor() {
    this.stateManager = new StateManager();
    this.editorPanel = null;
    this.stackPanel = null;
    this.heapPanel = null;
    this.metaspacePanel = null;
    this.consolePanel = null;
    this.arrowManager = null;
    this.controls = null;
    this.autoPlayTimer = null;
    this.animationSpeed = 500;
  }

  async init() {
    // Initialize editor
    this.editorPanel = new EditorPanel(document.getElementById('editorMount'));
    await this.editorPanel.init();

    // Initialize panels
    this.stackPanel = new StackPanel(document.getElementById('stackBody'));
    this.heapPanel = new HeapPanel(document.getElementById('heapBody'));
    this.metaspacePanel = new MetaspacePanel(document.getElementById('metaspaceBody'));
    this.consolePanel = new ConsolePanel(document.getElementById('consoleWrapper'));
    this.arrowManager = new ArrowManager(document.getElementById('arrowSvg'));

    // Initialize controls
    this.controls = new Controls({
      onRun: () => this.run(),
      onNext: () => this.nextStep(),
      onPrev: () => this.prevStep(),
      onReset: () => this.reset(),
      onExampleChange: (key) => this.loadExample(key),
      onAutoPlay: (playing) => this.toggleAutoPlay(playing),
      onSpeedChange: (speed) => { this.animationSpeed = speed; },
    });

    // Populate example dropdown
    this.populateExamples();

    // Load default example
    this.loadExample('hello-world');

    // Set initial state
    this.controls.updateStatus('ready');
    this.controls.setButtonStates({
      runDisabled: false,
      nextDisabled: true,
      prevDisabled: true,
      resetDisabled: true,
      autoPlayDisabled: true,
    });

    // Handle resize for arrows
    window.addEventListener('resize', () => {
      if (this.stateManager.hasSnapshots()) {
        const snap = this.stateManager.getCurrentSnapshot();
        if (snap) {
          requestAnimationFrame(() => this.arrowManager.render(snap.references));
        }
      }
    });

    console.log('JRE Visualizer initialized');
  }

  populateExamples() {
    const select = document.getElementById('exampleSelect');
    for (const [key, example] of Object.entries(EXAMPLES)) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = example.name;
      select.appendChild(option);
    }
  }

  loadExample(key) {
    const example = EXAMPLES[key];
    if (!example) return;

    this.reset();
    this.editorPanel.setCode(example.code);

    const select = document.getElementById('exampleSelect');
    if (select) select.value = key;
  }

  run() {
    const code = this.editorPanel.getCode();
    if (!code.trim()) return;

    try {
      // Parse
      const tokenizer = new Tokenizer(code);
      const tokens = tokenizer.tokenize();
      const parser = new Parser(tokens);
      const ast = parser.parse();

      // Interpret
      const interpreter = new Interpreter();
      const snapshots = interpreter.run(ast);

      // Load snapshots
      this.stateManager.load(snapshots);

      // Update UI
      this.controls.updateStatus('paused');
      this.controls.setButtonStates({
        runDisabled: false,
        nextDisabled: this.stateManager.isAtEnd(),
        prevDisabled: this.stateManager.isAtStart(),
        resetDisabled: false,
        autoPlayDisabled: false,
      });

      // Render first snapshot
      this.renderCurrentSnapshot();

      this.editorPanel.setReadOnly(true);

    } catch (e) {
      console.error('Execution error:', e);
      this.controls.updateStatus('error');
      this.consolePanel.render([`Error: ${e.message}`]);
    }
  }

  nextStep() {
    const snap = this.stateManager.nextStep();
    if (snap) {
      this.renderCurrentSnapshot();
      if (this.stateManager.isAtEnd()) {
        this.controls.updateStatus('completed');
        this.stopAutoPlay();
      }
    }
    this.updateButtonStates();
  }

  prevStep() {
    const snap = this.stateManager.prevStep();
    if (snap) {
      this.renderCurrentSnapshot();
      this.controls.updateStatus('paused');
    }
    this.updateButtonStates();
  }

  reset() {
    this.stopAutoPlay();
    this.stateManager.clear();
    this.editorPanel.clearHighlights();
    this.editorPanel.setReadOnly(false);
    this.stackPanel.render(null);
    this.heapPanel.render(null);
    this.metaspacePanel.render(null);
    this.consolePanel.clear();
    this.arrowManager.clear();

    this.controls.updateStatus('ready');
    this.controls.updateStepCounter(0, 0);
    this.controls.setButtonStates({
      runDisabled: false,
      nextDisabled: true,
      prevDisabled: true,
      resetDisabled: true,
      autoPlayDisabled: true,
    });
  }

  toggleAutoPlay(playing) {
    if (playing) {
      this.startAutoPlay();
    } else {
      this.stopAutoPlay();
    }
  }

  startAutoPlay() {
    this.controls.updateStatus('running');
    this.autoPlayTimer = setInterval(() => {
      if (this.stateManager.isAtEnd()) {
        this.stopAutoPlay();
        this.controls.updateStatus('completed');
        return;
      }
      this.nextStep();
    }, this.animationSpeed);
  }

  stopAutoPlay() {
    if (this.autoPlayTimer) {
      clearInterval(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
    this.controls.stopAutoPlay();
    if (this.stateManager.hasSnapshots() && !this.stateManager.isAtEnd()) {
      this.controls.updateStatus('paused');
    }
  }

  renderCurrentSnapshot() {
    const snap = this.stateManager.getCurrentSnapshot();
    if (!snap) return;

    const prevSnap = this.stateManager.getPreviousSnapshot();

    // Highlight line
    this.editorPanel.highlightLine(snap.line);

    // Render panels
    this.stackPanel.render(snap.stack, prevSnap?.stack);
    this.heapPanel.render(snap.heap);
    this.metaspacePanel.render(snap.metaspace);
    this.consolePanel.render(snap.console);

    // Draw arrows after DOM updates
    requestAnimationFrame(() => {
      this.arrowManager.render(snap.references);
    });

    // Update counter
    this.controls.updateStepCounter(
      this.stateManager.getCurrentStepNumber(),
      this.stateManager.getTotalSteps()
    );
  }

  updateButtonStates() {
    this.controls.setButtonStates({
      runDisabled: false,
      nextDisabled: this.stateManager.isAtEnd(),
      prevDisabled: this.stateManager.isAtStart(),
      resetDisabled: false,
      autoPlayDisabled: !this.stateManager.hasSnapshots(),
    });
  }
}

// ── Initialize ──
document.addEventListener('DOMContentLoaded', () => {
  const app = new JREVisualizer();
  app.init().catch(err => console.error('Init error:', err));
});
