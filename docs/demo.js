import { createCommandPalette } from "./command-palette.mjs";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
const hotkeyLabel = isMac ? "⌘K" : "Ctrl+K";

document.getElementById("shortcut-hint").textContent = hotkeyLabel;
document.getElementById("hero-kbd").textContent = hotkeyLabel;

const PRESETS = {
  portfolio: [
    {
      id: "projects",
      title: "Jump to Projects",
      subtitle: "Browse 20 shipped web & product builds",
      group: "Navigation",
      icon: "code",
      shortcut: ["G", "P"],
      keywords: ["work", "portfolio", "projects"],
    },
    {
      id: "case-studies",
      title: "Open Case Studies",
      subtitle: "Detailed engineering write-ups & metrics",
      group: "Navigation",
      icon: "file",
      shortcut: ["G", "C"],
      keywords: ["writeup", "metrics", "study"],
    },
    {
      id: "cv",
      title: "Download Resume / CV",
      subtitle: "Open PDF resume in English or Serbian",
      group: "Actions",
      icon: "file",
      shortcut: ["D", "C"],
      keywords: ["resume", "pdf", "hire"],
    },
    {
      id: "email",
      title: "Copy Contact Email",
      subtitle: "contact@pudar.me",
      group: "Actions",
      icon: "mail",
      shortcut: ["C", "E"],
      keywords: ["mail", "contact", "reach"],
    },
    {
      id: "theme",
      title: "Switch Palette Theme",
      subtitle: "Cycle Graphite, Midnight, and Light",
      group: "Appearance",
      icon: "palette",
      shortcut: ["T"],
      keywords: ["dark", "light", "theme", "color"],
    },
    {
      id: "github",
      title: "View Repository on GitHub",
      subtitle: "dusanpudar/vanilla-command-palette",
      group: "Links",
      icon: "link",
      keywords: ["source", "repo", "mit"],
    },
  ],
  saas: [
    {
      id: "new-project",
      title: "Create New Project",
      subtitle: "Initialize a blank workspace",
      group: "Workspace",
      icon: "terminal",
      shortcut: ["N"],
      keywords: ["add", "init", "create"],
    },
    {
      id: "invite",
      title: "Invite Team Member",
      subtitle: "Send a role-based workspace invite",
      group: "Workspace",
      icon: "mail",
      shortcut: ["I"],
      keywords: ["team", "user", "share"],
    },
    {
      id: "deploy",
      title: "Trigger Production Deploy",
      subtitle: "Build and promote main branch",
      group: "Deployments",
      icon: "code",
      shortcut: ["D"],
      keywords: ["release", "ship", "build"],
    },
    {
      id: "copy-id",
      title: "Copy Workspace ID",
      subtitle: "ws_9f3a2c8e14b0",
      group: "Utilities",
      icon: "copy",
      keywords: ["id", "clipboard"],
    },
    {
      id: "theme",
      title: "Switch Palette Theme",
      subtitle: "Cycle Graphite, Midnight, and Light",
      group: "Appearance",
      icon: "palette",
      shortcut: ["T"],
      keywords: ["dark", "light", "theme"],
    },
  ],
  docs: [
    {
      id: "quickstart",
      title: "Quick Start Guide",
      subtitle: "Include CSS & JS in 30 seconds",
      group: "Guides",
      icon: "file",
      keywords: ["install", "setup", "start"],
    },
    {
      id: "keyboard",
      title: "Keyboard Shortcuts Reference",
      subtitle: "Arrow keys, Home/End, Tab trap, Esc",
      group: "Guides",
      icon: "terminal",
      keywords: ["keys", "a11y", "aria"],
    },
    {
      id: "theming",
      title: "CSS Custom Properties",
      subtitle: "Customize --vcp-bg, --vcp-accent & light mode",
      group: "Customization",
      icon: "palette",
      keywords: ["css", "variables", "style"],
    },
    {
      id: "api",
      title: "JavaScript API Methods",
      subtitle: "open(), close(), setCommands(), setTheme()",
      group: "Reference",
      icon: "code",
      keywords: ["methods", "options", "callbacks"],
    },
  ],
};

let currentTheme = "dark";
let currentPreset = "portfolio";
let currentRawCode = "";

const eventLogEl = document.getElementById("event-log");
const commandListEl = document.getElementById("command-preview-list");
const presetCountEl = document.getElementById("preset-count");
const liveCodeEl = document.getElementById("live-code");

function logEvent(label, detail = "") {
  const now = new Date().toTimeString().slice(0, 8);
  const li = document.createElement("li");
  li.innerHTML = `<span>${now}</span> &mdash; <strong>${label}</strong>${detail ? ` (${detail})` : ""}`;
  eventLogEl.prepend(li);
  while (eventLogEl.children.length > 20) {
    eventLogEl.lastElementChild.remove();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function tok(cls, text) {
  return `<span class="${cls}">${escapeHtml(text)}</span>`;
}

function buildCommands(presetKey) {
  return PRESETS[presetKey].map((item) => ({
    ...item,
    action: () => {
      if (item.id === "theme") {
        const order = ["dark", "midnight", "light"];
        const next = order[(order.indexOf(currentTheme) + 1) % order.length];
        applyTheme(next);
      }
    },
  }));
}

const palette = createCommandPalette({
  commands: buildCommands(currentPreset),
  theme: currentTheme,
  placeholder: "Search commands or type keywords (e.g. pdf, theme)...",
  onOpen: () => logEvent("onOpen", "palette opened"),
  onClose: () => logEvent("onClose", "focus restored"),
  onSelect: (cmd) => logEvent("onSelect", cmd.title),
});

function renderPreviewList() {
  const items = PRESETS[currentPreset];
  presetCountEl.textContent = `${items.length} commands`;
  commandListEl.innerHTML = "";

  items.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cmd-chip";
    btn.innerHTML = `
      <span class="cmd-chip-left">
        <span class="cmd-chip-title">${escapeHtml(item.title)}</span>
        <span class="cmd-chip-group">${escapeHtml(item.group)}</span>
      </span>
      ${item.shortcut ? `<kbd>${escapeHtml(item.shortcut.join(" "))}</kbd>` : ""}
    `;
    btn.addEventListener("click", () => {
      palette.open();
      requestAnimationFrame(() => {
        palette.input.value = item.title;
        palette._handleInput();
      });
    });
    commandListEl.appendChild(btn);
  });
}

function renderCodeSnippet() {
  currentRawCode =
`<link rel="stylesheet" href="command-palette.css">
<script type="module">
  import { createCommandPalette } from "./command-palette.mjs";

  createCommandPalette({
    theme: "${currentTheme}",
    commands: [
      {
        title: "Jump to Projects",
        shortcut: ["G", "P"],
        href: "#projects",
      },
      {
        title: "Download CV",
        keywords: ["pdf", "resume"],
        href: "/cv.pdf",
      },
    ],
  });
</script>`;

  liveCodeEl.innerHTML = [
    `${tok("tok-pun", "<")}${tok("tok-kw", "link")} rel=${tok("tok-str", '"stylesheet"')} href=${tok("tok-str", '"command-palette.css"')}${tok("tok-pun", ">")}`,
    `${tok("tok-pun", "<")}${tok("tok-kw", "script")} type=${tok("tok-str", '"module"')}${tok("tok-pun", ">")}`,
    `  ${tok("tok-kw", "import")} { createCommandPalette } ${tok("tok-kw", "from")} ${tok("tok-str", '"./command-palette.mjs"')};`,
    "",
    `  ${tok("tok-fn", "createCommandPalette")}({`,
    `    theme: ${tok("tok-str", `"${currentTheme}"`)},`,
    `    commands: [`,
    `      { title: ${tok("tok-str", '"Jump to Projects"')}, href: ${tok("tok-str", '"#projects"')} },`,
    `      { title: ${tok("tok-str", '"Download CV"')}, keywords: [${tok("tok-str", '"pdf"')}], href: ${tok("tok-str", '"/cv.pdf"')} },`,
    `    ],`,
    `  });`,
    `${tok("tok-pun", "</")}${tok("tok-kw", "script")}${tok("tok-pun", ">")}`,
  ].join("\n");
}

function applyTheme(theme) {
  currentTheme = theme;
  palette.setTheme(theme);
  document.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.theme === theme);
  });
  renderCodeSnippet();
  logEvent("setTheme", theme);
}

function applyPreset(presetKey) {
  currentPreset = presetKey;
  palette.setCommands(buildCommands(presetKey));
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.preset === presetKey);
  });
  renderPreviewList();
  logEvent("setCommands", `${presetKey} (${PRESETS[presetKey].length})`);
}

document.getElementById("header-trigger").addEventListener("click", () => palette.open());
document.getElementById("hero-open").addEventListener("click", () => palette.open());

document.querySelectorAll("[data-prefill]").forEach((btn) => {
  btn.addEventListener("click", () => {
    palette.open();
    requestAnimationFrame(() => {
      palette.input.value = btn.dataset.prefill || "";
      palette._handleInput();
    });
  });
});

document.querySelectorAll("[data-theme]").forEach((btn) => {
  btn.addEventListener("click", () => applyTheme(btn.dataset.theme));
});

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
});

document.getElementById("clear-log-btn").addEventListener("click", () => {
  eventLogEl.innerHTML = "";
  logEvent("ready", `Press ${hotkeyLabel} to open`);
});

document.getElementById("copy-code-btn").addEventListener("click", async () => {
  const btn = document.getElementById("copy-code-btn");
  const label = btn.querySelector("span");
  try {
    await navigator.clipboard.writeText(currentRawCode);
    const prev = label.textContent;
    label.textContent = "Copied";
    btn.classList.add("copied");
    setTimeout(() => {
      label.textContent = prev;
      btn.classList.remove("copied");
    }, 1200);
  } catch {
    // Clipboard requires HTTPS or localhost
  }
});

renderPreviewList();
renderCodeSnippet();
logEvent("ready", `Press ${hotkeyLabel} to open`);
