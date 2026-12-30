#!/usr/bin/env node
/**
 * MergeGuard Repository & Documentation Integrity Check
 * Zero dependencies — runs on Node 24+ locally and in GitHub Actions CI.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const IGNORE_DIRS = new Set([".git", "node_modules", ".next", "out", "dist", "data"]);

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

const files = walk(ROOT);
const mdFiles = files.filter((f) => f.endsWith(".md"));
const errors = [];

const SECRET_PATTERNS = [
  { name: "AWS Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: "GitHub Classic Token", regex: /\bghp_[A-Za-z0-9]{36}\b/g },
  { name: "GitHub Fine-Grained PAT", regex: /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g },
  { name: "Private Key Block", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
];

for (const file of files) {
  if (file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".ico")) continue;
  const relFile = path.relative(ROOT, file);
  // Skip checking this script's own pattern definitions
  if (relFile === path.join("scripts", "check-docs.mjs")) continue;

  const content = fs.readFileSync(file, "utf8");
  for (const { name, regex } of SECRET_PATTERNS) {
    regex.lastIndex = 0;
    if (regex.test(content)) {
      errors.push(`[secret] Potential ${name} found in ${relFile}`);
    }
  }
}

const LINK_REGEX = /\[[^\]]+\]\((\.[^)#\s]+)(?:#[^)\s]*)?\)/g;

for (const file of mdFiles) {
  const relFile = path.relative(ROOT, file);
  const content = fs.readFileSync(file, "utf8");

  if (content.includes("file://")) {
    errors.push(`[link] Local file:// URL found in ${relFile}`);
  }

  let match;
  LINK_REGEX.lastIndex = 0;
  while ((match = LINK_REGEX.exec(content)) !== null) {
    const relTarget = match[1];
    const resolved = path.resolve(path.dirname(file), relTarget);
    if (!fs.existsSync(resolved)) {
      errors.push(`[link] Broken relative link in ${relFile}: ${relTarget}`);
    }
  }

  const lines = content.split(/\r?\n/);
  let inMermaid = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*```mermaid\s*$/.test(line)) {
      inMermaid = true;
      continue;
    }
    if (inMermaid && /^\s*```\s*$/.test(line)) {
      inMermaid = false;
      continue;
    }
    if (inMermaid && /\[[^"]/.test(line) && !/^\s*\[\*\]/.test(line)) {
      errors.push(`[mermaid] Unquoted bracket label in ${relFile}:${i + 1}: ${line.trim()}`);
    }
  }
  if (inMermaid) {
    errors.push(`[mermaid] Unclosed mermaid fence in ${relFile}`);
  }
}

if (errors.length > 0) {
  console.error("MergeGuard repository checks failed:\n" + errors.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}

console.log(`MergeGuard checks passed (${mdFiles.length} markdown files, ${files.length} total files checked).`);
