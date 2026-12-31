import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Offline, best-effort secret scan across the working tree and every Git blob.
// For CI/production coverage, also run dedicated scanners (gitleaks / trufflehog).
const PATTERNS = [
  ['Private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{20,})\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['Stripe secret', /\b(?:sk_live|rk_live)_[A-Za-z0-9]{16,}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{20,}\b/],
];

const mask = (value) =>
  value.length <= 12 ? '[MASKED]' : `${value.slice(0, 4)}***${value.slice(-4)}`;

const hits = [];
const scan = (text, source) => {
  for (const [name, re] of PATTERNS) {
    const match = text.match(re);
    if (match) hits.push({ source, name, masked: mask(match[0]) });
  }
};

const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.output', '.vite'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && fs.statSync(full).size < 2 * 1024 * 1024) {
      const buf = fs.readFileSync(full);
      if (buf.includes(0)) continue;
      scan(buf.toString('utf8'), full.replace(/\\/g, '/'));
    }
  }
};
walk(process.cwd());

let oids = [];
try {
  const list = execFileSync('git', ['rev-list', '--objects', '--all'], { encoding: 'utf8' });
  oids = [...new Set(list.trim().split('\n').map((line) => line.split(' ')[0]).filter(Boolean))];
} catch {
  oids = [];
}

let gitBlobsScanned = 0;
if (oids.length) {
  const batch = execFileSync('git', ['cat-file', '--batch'], {
    input: `${oids.join('\n')}\n`,
    maxBuffer: 128 * 1024 * 1024,
  });
  let offset = 0;
  for (const oid of oids) {
    const lineEnd = batch.indexOf(0x0a, offset);
    if (lineEnd < 0) break;
    const header = batch.subarray(offset, lineEnd).toString('utf8');
    const parts = header.split(' ');
    offset = lineEnd + 1;
    if (parts[1] !== 'blob') continue;
    const size = Number(parts[2]);
    const content = batch.subarray(offset, offset + size);
    offset += size + 1; // trailing newline
    gitBlobsScanned += 1;
    if (size < 2 * 1024 * 1024 && !content.includes(0)) {
      scan(content.toString('utf8'), `git:${oid.slice(0, 12)}`);
    }
  }
}

console.log(JSON.stringify({ gitObjects: oids.length, gitBlobsScanned, hits }, null, 2));
if (hits.length) process.exit(2);
