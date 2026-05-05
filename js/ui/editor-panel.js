// ═══════════════════════════════════════
// JRE Visualizer — Editor Panel UI
// ═══════════════════════════════════════

export class EditorPanel {
  constructor(mountEl) {
    this.mountEl = mountEl;
    this.editor = null;
    this.currentDecorations = [];
    this.executedDecorations = [];
  }

  async init() {
    // Wait for Monaco to be available
    return new Promise((resolve) => {
      if (window.monaco) {
        this.createEditor();
        resolve();
        return;
      }

      require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' }});
      require(['vs/editor/editor.main'], () => {
        // Define custom dark theme
        monaco.editor.defineTheme('jre-dark', {
          base: 'vs-dark',
          inherit: true,
          rules: [
            { token: 'keyword', foreground: 'c678dd', fontStyle: 'bold' },
            { token: 'type', foreground: 'e5c07b' },
            { token: 'string', foreground: '98c379' },
            { token: 'number', foreground: 'd19a66' },
            { token: 'comment', foreground: '5c6370', fontStyle: 'italic' },
            { token: 'delimiter', foreground: 'abb2bf' },
            { token: 'identifier', foreground: 'e06c75' },
          ],
          colors: {
            'editor.background': '#000000',
            'editor.foreground': '#abb2bf',
            'editor.lineHighlightBackground': '#ffffff08',
            'editorLineNumber.foreground': '#ffffff25',
            'editorLineNumber.activeForeground': '#ffffff70',
            'editor.selectionBackground': '#264f78',
            'editorCursor.foreground': '#00d4ff',
            'editor.inactiveSelectionBackground': '#264f7840',
          }
        });

        this.createEditor();
        resolve();
      });
    });
  }

  createEditor() {
    this.editor = monaco.editor.create(this.mountEl, {
      value: '',
      language: 'java',
      theme: 'jre-dark',
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      lineNumbers: 'on',
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      padding: { top: 12, bottom: 12 },
      renderLineHighlight: 'line',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      bracketPairColorization: { enabled: true },
      tabSize: 4,
      wordWrap: 'off',
      folding: true,
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      overviewRulerBorder: false,
      scrollbar: {
        vertical: 'auto',
        horizontal: 'auto',
        verticalScrollbarSize: 6,
        horizontalScrollbarSize: 6,
      }
    });
  }

  setCode(code) {
    if (this.editor) {
      this.editor.setValue(code);
      this.clearHighlights();
    }
  }

  getCode() {
    return this.editor ? this.editor.getValue() : '';
  }

  highlightLine(lineNumber, executedLines = []) {
    if (!this.editor) return;

    const decorations = [];

    // Current executing line
    if (lineNumber > 0) {
      decorations.push({
        range: new monaco.Range(lineNumber, 1, lineNumber, 1),
        options: {
          isWholeLine: true,
          className: 'executing-line-highlight',
          glyphMarginClassName: 'executing-line-glyph',
        }
      });
    }

    this.currentDecorations = this.editor.deltaDecorations(
      this.currentDecorations,
      decorations
    );

    // Scroll to line
    if (lineNumber > 0) {
      this.editor.revealLineInCenter(lineNumber);
    }
  }

  clearHighlights() {
    if (!this.editor) return;
    this.currentDecorations = this.editor.deltaDecorations(this.currentDecorations, []);
    this.executedDecorations = this.editor.deltaDecorations(this.executedDecorations, []);
  }

  setReadOnly(readOnly) {
    if (this.editor) {
      this.editor.updateOptions({ readOnly });
    }
  }
}
