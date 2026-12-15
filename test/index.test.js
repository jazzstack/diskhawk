import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatBytes, matchesExclude, scanDirectory, summarize, toTable } from '../src/index.js';

test('formatBytes renders human sizes', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB');
  assert.equal(formatBytes(1500 * 1024 * 1024), '1.5 GB');
});

test('matchesExclude handles names and paths', () => {
  assert.equal(matchesExclude('node_modules', ['node_modules', '.git']), true);
  assert.equal(matchesExclude('.git', ['node_modules', '.git']), true);
  assert.equal(matchesExclude('src', ['node_modules']), false);
});

test('scanDirectory reports files, directories and total size', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'diskhawk-'));
  try {
    await mkdir(join(dir, 'sub'));
    await writeFile(join(dir, 'small.txt'), 'abc');
    await writeFile(join(dir, 'sub', 'big.bin'), Buffer.alloc(2048));

    const scan = await scanDirectory(dir, { depth: 3 });
    assert.equal(scan.files.length, 2);
    assert.equal(scan.dirs.length, 1);
    assert.equal(scan.total, 2051);
    assert.equal(scan.dirs[0].size, 2048);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('summarize sorts, filters and formats', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'diskhawk-'));
  try {
    await writeFile(join(dir, 'a.bin'), Buffer.alloc(1024));
    await writeFile(join(dir, 'b.bin'), Buffer.alloc(2048));
    const scan = await scanDirectory(dir, { depth: 2 });
    const summary = summarize(scan, dir, { top: 1 });
    assert.equal(summary.items.length, 1);
    assert.match(summary.items[0].path, /b\.bin$/);
    assert.equal(summary.items[0].human, '2.0 KB');
    assert.match(toTable(summary), /2\.0 KB  file/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
