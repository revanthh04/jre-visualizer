# ☕ JRE Visualizer

**An interactive web-based tool that visually simulates how Java code executes at the memory level — Stack, Heap, and Metaspace — step by step.**

> Built for Java education. Write or paste any Java code, click Run, and step through execution watching memory change in real-time.

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🖥️ **Code Editor** | Monaco Editor with Java syntax highlighting |
| ▶️ **Step-Through** | Next, Previous, Auto-Play, and Reset controls |
| 📦 **Stack Memory** | Animated stack frames with push/pop visualization |
| 💎 **Heap Memory** | Object and array allocation with reference tracking |
| 🧬 **Metaspace** | Class metadata loading with static variables |
| 🔗 **Reference Arrows** | SVG arrows connecting stack variables to heap objects |
| 🏊 **String Pool** | String literal pooling visualization |
| 📺 **Console Output** | Terminal-style output for System.out.println |
| ♻️ **Garbage Collection** | Visual indication of GC-eligible objects |
| 📂 **10 Examples** | Pre-loaded programs demonstrating JRE concepts |
| ⌨️ **Keyboard Shortcuts** | Arrow keys, Space, R, Escape |
| 🎨 **Premium Design** | Dark theme with glassmorphism and smooth animations |

## 🚀 Live Demo

👉 **[Open JRE Visualizer](https://your-username.github.io/jre-visualizer/)**

## 📂 Pre-loaded Examples

1. **Hello World** — Basic main method, System.out.println
2. **Variables & Types** — Primitives, arithmetic, type display
3. **Object Creation** — `new` keyword, heap allocation, constructors
4. **Method Calls** — Stack frame push/pop lifecycle
5. **Arrays** — Array creation, for-loop iteration
6. **Static vs Instance** — Static in metaspace vs instance in heap
7. **String Pool** — String literal pooling behavior
8. **Recursion** — Factorial with deep stack frames
9. **Constructor Chaining** — `this()` between constructors
10. **Garbage Collection** — Objects losing references

## 🛠️ Tech Stack

- **HTML5 + CSS3 + Vanilla JavaScript** — Zero frameworks
- **Monaco Editor** (CDN) — VS Code's editor engine
- **SVG** — Reference arrows
- **CSS Animations** — All transitions
- **100% Client-Side** — No backend needed

## 📦 Project Structure

```
jre-visualizer/
├── index.html              # Main HTML shell
├── css/
│   ├── variables.css       # Design tokens
│   ├── layout.css          # 3-panel grid
│   ├── editor.css          # Editor styles
│   ├── stack.css           # Stack panel styles
│   ├── heap.css            # Heap + Metaspace styles
│   ├── console.css         # Console styles
│   ├── controls.css        # Button styles
│   ├── arrows.css          # SVG arrow styles
│   └── animations.css      # Keyframe animations
├── js/
│   ├── app.js              # Main entry point
│   ├── parser/
│   │   ├── tokenizer.js    # Java lexer
│   │   └── parser.js       # AST builder
│   ├── interpreter/
│   │   ├── interpreter.js  # Execution engine
│   │   ├── environment.js  # Stack frames
│   │   └── heap-manager.js # Heap allocation
│   ├── state/
│   │   └── state-manager.js
│   ├── ui/
│   │   ├── editor-panel.js
│   │   ├── stack-panel.js
│   │   ├── heap-panel.js
│   │   ├── metaspace-panel.js
│   │   ├── console-panel.js
│   │   ├── arrow-manager.js
│   │   └── controls.js
│   └── examples/
│       └── examples.js     # 10 pre-loaded programs
└── README.md
```

## 🎮 Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `→` or `Space` | Next Step |
| `←` | Previous Step |
| `R` | Run |
| `Escape` | Reset |

## 🖥️ How to Run Locally

```bash
# Clone the repository
git clone https://github.com/your-username/jre-visualizer.git

# Open index.html in any browser
open index.html
```

No build step needed — it's pure HTML/CSS/JS!

## 📤 Deploy to GitHub Pages

1. Push to GitHub
2. Go to Settings → Pages
3. Set source to `main` branch, root folder
4. Your site will be live at `https://your-username.github.io/jre-visualizer/`

## 📜 License

MIT License — feel free to use, modify, and share.
