<div align="center">

<img src=".github/assets/header.svg" width="880" alt="vanilla-command-palette preview showing Ctrl+K command menu and fuzzy search">

<br><br>

[![GitHub Repo](https://img.shields.io/badge/github-vanilla--command--palette-c5f467?style=for-the-badge&labelColor=17191c&logo=github&logoColor=c5f467)](https://github.com/dusanpudar/vanilla-command-palette)
[![Live Playground](https://img.shields.io/badge/live%20demo-playground-c5f467?style=for-the-badge&labelColor=17191c)](https://dusanpudar.github.io/vanilla-command-palette/)
[![CI](https://img.shields.io/github/actions/workflow/status/dusanpudar/vanilla-command-palette/ci.yml?branch=main&style=for-the-badge&labelColor=17191c&color=c5f467&label=tests)](https://github.com/dusanpudar/vanilla-command-palette/actions/workflows/ci.yml)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-c5f467?style=for-the-badge&labelColor=17191c)](package.json)
[![Built by pudar.me](https://img.shields.io/badge/built%20by-pudar.me-c5f467?style=for-the-badge&labelColor=17191c)](https://pudar.me/)

</div>

---

## `$ cat features.md`

```diff
+ Zero runtime dependencies — pure HTML, CSS, and Vanilla JS
+ Subsequence fuzzy scoring with safe <mark> match highlighting
+ Global Ctrl+K / Cmd+K shortcut with circular arrow navigation & Home/End
+ Full ARIA dialog/combobox/listbox roles, Tab focus trap & focus restoration
+ Three built-in themes (Graphite dark, Midnight, Light) via CSS variables
+ Dual ESM, CommonJS, and drop-in browser IIFE builds
```

## `$ cat usage.html`

Drop the CSS and JS files onto any HTML page:

```html
<link rel="stylesheet" href="command-palette.css">
<script type="module">
  import { createCommandPalette } from "./command-palette.mjs";

  const palette = createCommandPalette({
    theme: "dark", // "dark" | "midnight" | "light"
    commands: [
      {
        title: "Jump to Projects",
        subtitle: "Browse shipped web builds",
        group: "Navigation",
        icon: "code",
        shortcut: ["G", "P"],
        href: "#projects",
      },
      {
        title: "Download Resume / CV",
        keywords: ["pdf", "resume"],
        icon: "file",
        href: "/cv.pdf",
      },
      {
        title: "Copy Contact Email",
        icon: "mail",
        action: () => navigator.clipboard.writeText("contact@pudar.me"),
      },
    ],
  });
</script>
```

Or use the classic `<script src="command-palette.iife.js"></script>` bundle, which exposes `window.createCommandPalette` and `window.CommandPalette`.

## `$ cat api.js`

| Method / Option | Description |
|---|---|
| `createCommandPalette(options)` | Creates, mounts, and returns a `CommandPalette` instance |
| `palette.open()` / `close()` / `toggle()` | Programmatically open, close, or toggle the modal |
| `palette.setCommands(commands)` | Replace available commands dynamically at runtime |
| `palette.setTheme(theme)` | Switch between `"dark"`, `"midnight"`, and `"light"` |
| `palette.destroy()` | Remove DOM nodes and global key listeners |
| `onOpen`, `onClose`, `onSelect` | Lifecycle callbacks receiving the selected command |

## `$ tree`

```text
vanilla-command-palette/
├── .github/
│   ├── assets/header.svg         # banner preview
│   ├── ISSUE_TEMPLATE/           # bug report & feature request forms
│   ├── workflows/ci.yml          # Node 20 & 22 automated tests
│   └── dependabot.yml
├── dist/
│   ├── command-palette.mjs       # ES module bundle
│   ├── command-palette.cjs       # CommonJS bundle
│   ├── command-palette.iife.js   # browser <script> global bundle
│   └── command-palette.css       # styles + CSS variable themes
├── docs/
│   ├── index.html                # live studio & demo page (GitHub Pages)
│   ├── demo.css
│   └── demo.js
├── scripts/
│   └── build.js                  # builds dist/ and syncs docs/
├── src/
│   ├── matcher.mjs               # fuzzy search, highlight & wrap-around logic
│   ├── command-palette.js        # CommandPalette UI + keyboard/ARIA handlers
│   └── command-palette.css       # base & theme stylesheets
├── test/
│   └── index.test.js             # Node test runner suite (6 tests)
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                       # MIT
├── SECURITY.md
└── package.json
```

## `$ npm test`

```bash
npm install
npm test
```

---

<sub>Built and maintained by <a href="https://pudar.me/">Dušan Pudar</a>, Web / Frontend Developer from Belgrade.</sub>
