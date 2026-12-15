import { readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  const units = ['KB', 'MB', 'GB', 'TB', 'PB'];
  let size = value / 1024;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size >= 100 ? size.toFixed(0) : size.toFixed(1)} ${units[index]}`;
}

export function matchesExclude(name, patterns = []) {
  return (patterns || []).filter(Boolean).some((pattern) => {
    const value = String(pattern).replace(/^\.\//, '').replace(/\/$/, '');
    return name === value || name.startsWith(`${value}/`);
  });
}

export async function scanDirectory(root = '.', options = {}) {
  const maxDepth = Number(options.depth ?? 4);
  const excluded = options.exclude || [];
  const dirs = [];

  async function walk(dir, depth) {
    const found = [];
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return found;
    }

    for (const entry of entries) {
      if (matchesExclude(entry.name, excluded)) continue;
      const full = join(dir, entry.name);
      try {
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory()) {
          if (depth + 1 > maxDepth) continue;
          const children = await walk(full, depth + 1);
          dirs.push({
            path: full,
            size: children.reduce((sum, item) => sum + item.size, 0),
            type: 'dir'
          });
          found.push(...children);
        } else if (entry.isFile()) {
          const info = await stat(full);
          found.push({ path: full, size: info.size, type: 'file' });
        }
      } catch {
        // Skip files that vanish or cannot be read.
      }
    }
    return found;
  }

  const files = await walk(root, 0);
  return { files, dirs, total: files.reduce((sum, file) => sum + file.size, 0) };
}

export function summarize(scan, root = '.', options = {}) {
  const minBytes = Number(options.minMb || 0) * 1024 * 1024;
  const top = Number(options.top || 20);
  const items = [...scan.files, ...scan.dirs]
    .filter((item) => item.size >= minBytes)
    .sort((a, b) => b.size - a.size)
    .slice(0, top)
    .map((item) => ({
      path: relative(root, item.path) || '.',
      size: item.size,
      human: formatBytes(item.size),
      type: item.type
    }));

  return { total: scan.total, humanTotal: formatBytes(scan.total), items };
}

export function toTable(summary) {
  const head = ['SIZE', 'TYPE', 'PATH'];
  const body = summary.items.map((item) => [item.human, item.type, item.path]);
  if (!body.length) return `No entries found (total: ${summary.humanTotal}).`;

  const widths = head.map((label, index) =>
    Math.max(label.length, ...body.map((cells) => String(cells[index]).length))
  );
  const render = (cells) =>
    cells.map((cell, index) => String(cell).padEnd(widths[index])).join('  ').trimEnd();

  return `${summary.humanTotal} total\n${[render(head), widths.map((w) => '-'.repeat(w)).join('  '), ...body.map(render)].join('\n')}`;
}
