<div align="center">

<img src=".github/assets/header.svg" width="880" alt="vanilla-command-palette preview showing Ctrl+K command menu and fuzzy search">

# vanilla-command-palette

**Zero-dependency `Ctrl+K` / `Cmd+K` command palette in pure HTML, CSS, and Vanilla JS.**

A lightweight, accessible command menu with subsequence fuzzy search, safe `<mark>` match highlighting, keyboard navigation, and three CSS-variable themes. Built for static sites and strict Content Security Policy environments.

[![CI](https://github.com/dusanpudar/vanilla-command-palette/actions/workflows/ci.yml/badge.svg?style=flat-square)](https://github.com/dusanpudar/vanilla-command-palette/actions/workflows/ci.yml)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-c5f467?labelColor=17191c&style=flat-square)
![Accessibility: ARIA + Focus Trap](https://img.shields.io/badge/a11y-ARIA%20%2B%20focus%20trap-c5f467?labelColor=17191c&style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-f3f4f2?labelColor=17191c&style=flat-square)

[Live Playground](https://pudar.me/vanilla-command-palette/) · [Changelog](./CHANGELOG.md) · [Security Policy](./SECURITY.md)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [License & Credits](#license--credits)

## Overview

`vanilla-command-palette` provides keyboard-first site navigation and quick actions without pulling in React, state managers, or icon libraries. It safely highlights matched query characters using DOM nodes (`<mark>`) rather than `innerHTML` and restores focus to the trigger element on close.

## Features

- **Subsequence fuzzy matching:** Scores character proximity and word boundaries in `src/matcher.mjs` and wraps matched characters in safe DOM `<mark>` nodes.
- **Full keyboard and ARIA support:** Global `Ctrl+K` / `Cmd+K` shortcut, circular `ArrowUp` / `ArrowDown` navigation, `Home` / `End` jumps, `Tab` focus trap, and `dialog` / `combobox` / `listbox` roles.
- **Three built-in themes:** Supports `"dark"`, `"midnight"`, and `"light"` via CSS custom properties.
- **Dynamic runtime API:** Exposes `open()`, `close()`, `toggle()`, `setCommands()`, `setTheme()`, `destroy()`, and `onOpen` / `onClose` / `onSelect` callbacks.
- **Multiple bundle formats:** Ships ESM (`dist/command-palette.mjs`), CommonJS (`dist/command-palette.cjs`), and drop-in browser IIFE (`dist/command-palette.iife.js`) plus `dist/command-palette.css`.

## Tech Stack

- **Library:** HTML5, CSS3 Custom Properties, Vanilla JavaScript (`ES2022`)
- **Build & Testing:** Node.js (`>=18`), `node:test`, custom build script (`scripts/build.js`)
- **CI & Demo:** GitHub Actions (Node 20 & 22), GitHub Pages (`docs/`)

## Getting Started

### Prerequisites

- **Node.js** `>=18`

### Installation

```bash
git clone https://github.com/dusanpudar/vanilla-command-palette.git
cd vanilla-command-palette
```

Or install via npm:

```bash
npm install vanilla-command-palette
```

### Usage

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
        title: "Copy Contact Email",
        icon: "mail",
        action: () => navigator.clipboard.writeText("contact@pudar.me"),
      },
    ],
  });
</script>
```

Or include `dist/command-palette.iife.js` directly via `<script>` to use `window.createCommandPalette`.

```bash
npm run build    # Build ESM, CJS, IIFE, and CSS into dist/
npm test         # Build and run node:test suite
```

## Project Structure

```text
vanilla-command-palette/
├── .github/
│   ├── assets/header.svg       Preview graphic
│   └── workflows/              CI and release workflows
├── dist/                       Built ESM, CJS, IIFE, and CSS bundles
├── docs/                       Interactive GitHub Pages studio
├── scripts/
│   └── build.js                Generates dist/ bundles
├── src/
│   ├── command-palette.css     Themes and modal layout styles
│   ├── command-palette.js      Modal, keyboard, and ARIA implementation
│   └── matcher.mjs             Subsequence fuzzy scorer
├── test/
│   └── index.test.js           Automated node:test suite
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                     MIT License
├── SECURITY.md
└── package.json
```

## License & Credits

Licensed under the [MIT License](./LICENSE).

© [Dušan Pudar](https://pudar.me).

---

Built with care.
