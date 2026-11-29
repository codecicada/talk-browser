# Design

## ADR 1: Built-in recursive `readdirSync` instead of `walk`

### Context

`sourceFiles` comes from `walk('src')`, a recursive helper over `readdirSync(..., { withFileTypes: true })` that descends into directories and keeps `.js`/`.vue` file paths. `readdirSync(dir, { recursive: true })` returns every entry under `dir`, files and directories, as paths relative to `dir`, in no guaranteed order. On Node 24.22.3 both approaches give the same 22 paths once filtered, prefixed with `src/` and sorted. `src/` has no symlinks and no directories whose names end in `.js` or `.vue`.

### Decision

Build `sourceFiles` as `readdirSync(appRoot + 'src', { recursive: true })`, keep paths matching `/\.(js|vue)$/`, prefix each with `src/`, and sort.

### Consequences

The helper and its comment go away. A directory named `*.js` or `*.vue` under `src/` would now be listed and break `readFileSync`; none exists and the test would fail loudly if one appeared. The explicit `.sort()` keeps the order stable.

### Alternatives

- Keep `walk`. Rejected: it only works around Node 20.0, which `engines` no longer allows.
- `readdirSync` with `recursive` and `withFileTypes`, filtering `isFile()`. Rejected: it keeps the directory guard but needs `parentPath` joins to rebuild paths, which is more code than the helper it replaces.
