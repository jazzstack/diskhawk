# diskhawk

A small Linux CLI that answers the question "what is taking up all my disk?" without pulling in a dependency tree. Zero runtime dependencies, Node.js 18+.

## Install

```bash
git clone https://github.com/jazzstack/diskhawk.git
cd diskhawk
npm link
```

## Usage

```bash
diskhawk                                   # scan current directory
diskhawk /var/log --top 15
diskhawk ~/Downloads --min-mb 50
diskhawk . --exclude node_modules,.git --depth 3
diskhawk . --json | jq '.items[] | select(.size > 100000000)'
```

Example:

```text
842.0 MB total
SIZE      TYPE  PATH
620.0 MB  dir   cache
180.0 MB  file  dumps/core.2026-01-04
42.0 MB   file  video/recording.mp4
```

Symlinks are skipped, unreadable paths are ignored, and `--depth` stops recursion so scanning a large tree stays predictable.

## Tests

```bash
npm test
```

## License

MIT © jazzstack
