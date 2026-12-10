#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const DOCS = path.join(ROOT, "docs");

fs.mkdirSync(DIST, { recursive: true });
fs.mkdirSync(DOCS, { recursive: true });

const matcher = fs.readFileSync(path.join(ROOT, "src", "matcher.mjs"), "utf8");
const palette = fs.readFileSync(path.join(ROOT, "src", "command-palette.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "src", "command-palette.css"), "utf8");

// Combine matcher + palette cleanly into single standalone ESM/CJS/IIFE bundles
const strippedPalette = palette
  .replace(/import\s*\{[\s\S]*?\}\s*from\s*["']\.\/matcher\.mjs["'];\s*/, "")
  .trim();

const esm = `${matcher.trim()}\n\n${strippedPalette}\n`;

const cjs = `${esm
  .replace(/export function (\w+)/g, "function $1")
  .replace(/export class (\w+)/g, "class $1")}
module.exports = {
  escapeHtml,
  fuzzyScore,
  highlightMatch,
  filterCommands,
  nextIndex,
  CommandPalette,
  createCommandPalette,
};
`;

const iife = `(function (global) {
  "use strict";
${esm
  .replace(/export function (\w+)/g, "function $1")
  .replace(/export class (\w+)/g, "class $1")
  .split("\n")
  .map((line) => "  " + line)
  .join("\n")}
  global.CommandPalette = CommandPalette;
  global.createCommandPalette = createCommandPalette;
})(typeof window !== "undefined" ? window : globalThis);
`;

fs.writeFileSync(path.join(DIST, "command-palette.mjs"), esm);
fs.writeFileSync(path.join(DIST, "command-palette.cjs"), cjs);
fs.writeFileSync(path.join(DIST, "command-palette.iife.js"), iife);
fs.writeFileSync(path.join(DIST, "command-palette.css"), css);

// Keep docs/ demo assets in sync for GitHub Pages
fs.writeFileSync(path.join(DOCS, "command-palette.mjs"), esm);
fs.writeFileSync(path.join(DOCS, "command-palette.css"), css);

console.log("built dist/ and synced docs/command-palette.{mjs,css}");
