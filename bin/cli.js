#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { scanDirectory, summarize, toTable } from '../src/index.js';

const HELP = `diskhawk — find what is eating your disk space

Usage:
  diskhawk [path] [--top 20] [--min-mb 10] [--depth 4]
           [--exclude node_modules,.git,dist] [--json]

Options:
  --top <n>        Show the n largest entries (default 20)
  --min-mb <n>     Ignore entries smaller than n MB
  --depth <n>      How deep to descend (default 4)
  --exclude <list> Comma-separated directory names to skip
  --json           Machine-readable output
  -h, --help       Show this help
`;

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    top: { type: 'string' },
    'min-mb': { type: 'string' },
    depth: { type: 'string' },
    exclude: { type: 'string' },
    json: { type: 'boolean' },
    help: { type: 'boolean', short: 'h' }
  },
  allowPositionals: true
});

if (values.help) {
  console.log(HELP);
  process.exit(0);
}

try {
  const root = positionals[0] || '.';
  const scan = await scanDirectory(root, {
    depth: values.depth,
    exclude: values.exclude ? values.exclude.split(',') : []
  });
  const summary = summarize(scan, root, { top: values.top, minMb: values['min-mb'] });

  console.log(values.json ? JSON.stringify(summary, null, 2) : toTable(summary));
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exitCode = 1;
}

