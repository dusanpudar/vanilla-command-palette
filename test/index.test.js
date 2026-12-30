import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  escapeHtml,
  fuzzyScore,
  highlightMatch,
  filterCommands,
  nextIndex,
  CommandPalette,
  createCommandPalette,
} from "../dist/command-palette.mjs";

const require = createRequire(import.meta.url);
const cjs = require("../dist/command-palette.cjs");

test("fuzzyScore prioritizes prefix and word-boundary matches", () => {
  const prefix = fuzzyScore("proj", "Projects");
  const subseq = fuzzyScore("proj", "Open Portfolio Journal");
  assert.ok(prefix && subseq);
  assert.ok(prefix.score > subseq.score);
  assert.deepEqual(prefix.indices, [0, 1, 2, 3]);
});

test("fuzzyScore matches keywords when label does not match", () => {
  const hit = fuzzyScore("pdf", "Download CV", ["resume", "pdf"]);
  assert.ok(hit);
  assert.deepEqual(hit.indices, []);
  assert.equal(fuzzyScore("xyz", "Download CV", ["resume", "pdf"]), null);
});

test("highlightMatch wraps matched letters and escapes HTML safely", () => {
  assert.equal(highlightMatch("Projects", [0, 1, 2]), "<mark>Pro</mark>jects");
  assert.equal(escapeHtml('<script>"alert"</script>'), "&lt;script&gt;&quot;alert&quot;&lt;/script&gt;");
  assert.equal(highlightMatch("<b>Hi</b>", [3]), "&lt;b&gt;<mark>H</mark>i&lt;/b&gt;");
});

test("filterCommands filters and sorts by score, preserving order on empty query", () => {
  const commands = [
    { id: "1", title: "Home", subtitle: "Landing page", group: "Navigation" },
    { id: "2", title: "GitHub Profile", subtitle: "Open source repos", keywords: ["code"] },
    { id: "3", title: "Contact Email", subtitle: "Write a message" },
  ];

  const all = filterCommands(commands, "");
  assert.equal(all.length, 3);
  assert.equal(all[0].command.id, "1");

  const codeHits = filterCommands(commands, "code");
  assert.equal(codeHits.length, 1);
  assert.equal(codeHits[0].command.id, "2");

  const subHits = filterCommands(commands, "message");
  assert.equal(subHits.length, 1);
  assert.equal(subHits[0].command.id, "3");
});

test("nextIndex wraps around cleanly in both directions", () => {
  assert.equal(nextIndex(0, -1, 4), 3);
  assert.equal(nextIndex(3, 1, 4), 0);
  assert.equal(nextIndex(1, 1, 4), 2);
  assert.equal(nextIndex(0, 1, 0), -1);
});

test("filterCommands ignores null/non-object entries without throwing", () => {
  const dirty = [null, undefined, "bad", { id: "ok", title: "Settings" }];
  assert.equal(filterCommands(dirty, "").length, 1);
  const hits = filterCommands(dirty, "set");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].command.id, "ok");
});

test("_handleGlobalKeyDown ignores events with missing key and handles Ctrl+K / Escape", () => {
  let toggled = 0;
  let closed = 0;
  let prevented = 0;
  const fakePalette = {
    isOpen: false,
    toggle: () => { toggled += 1; fakePalette.isOpen = !fakePalette.isOpen; },
    close: () => { closed += 1; fakePalette.isOpen = false; },
  };
  const handler = CommandPalette.prototype._handleGlobalKeyDown;

  // Autofill / synthetic event without e.key should not throw
  handler.call(fakePalette, { ctrlKey: true, preventDefault: () => { prevented += 1; } });
  assert.equal(toggled, 0);

  handler.call(fakePalette, { ctrlKey: true, key: "K", preventDefault: () => { prevented += 1; } });
  assert.equal(toggled, 1);
  assert.equal(fakePalette.isOpen, true);

  handler.call(fakePalette, { key: "Escape", preventDefault: () => { prevented += 1; } });
  assert.equal(closed, 1);
  assert.equal(prevented, 2);
});

test("CommonJS bundle exports identical API", () => {
  assert.equal(typeof cjs.CommandPalette, "function");
  assert.equal(typeof cjs.createCommandPalette, "function");
  assert.equal(typeof CommandPalette, "function");
  assert.equal(typeof createCommandPalette, "function");
  assert.equal(cjs.nextIndex(2, 1, 3), 0);
});
