# Design

## ADR 1: Node.js 24, not 26

### Context

Node 24 (Krypton) is in maintenance LTS until April 2028. Node 26 (Lithium) is active LTS until April 2029. Local development runs 24.x with npm 11. On a copy of `talk_browser/` under Node 24.22.3, `npm ci`, the 241 tests, the 100% coverage gate, lint and build all pass. Four `@nextcloud` dev packages declare `node: ^20.0.0`, so `npm ci` prints `EBADENGINE` warnings on any version above 20.

### Decision

Target Node 24.

### Consequences

CI and local runs agree on the only version proven here. Another bump is due before April 2028. The `EBADENGINE` warnings stay until Nextcloud widens those ranges; without `engine-strict` they do not fail the install.

### Alternatives

- Node 26. Rejected for now: one more year of support, but no local run proves it, and the Nextcloud warnings would be the same.

## ADR 2: One root `.nvmrc` as the version source

### Context

Four `actions/setup-node` steps name `node-version: 20`: three in `ci.yml`, one in `e2e.yml`. `defaults.run.working-directory` does not apply to `uses:` steps, so `setup-node` resolves `node-version-file` from the repository root. `nvm use` searches parent directories, so a root file also covers work in `talk_browser/`.

### Decision

Add `.nvmrc` containing `24` at the repository root. Every `setup-node` step uses `node-version-file: .nvmrc` instead of `node-version`.

### Consequences

A future bump edits one file for CI and local runs, plus `engines` and the spec. The workflows no longer show the version inline.

### Alternatives

- `node-version: 24` in each step. Rejected: four copies that can drift, and none of them is read locally.
- One `.nvmrc` per package. Rejected: both packages build in the same job on the same runtime.

## ADR 3: Hard `engines` floor

### Context

Both `package.json` files declare `node: >=20.0.0`; the app also declares `npm: >=9.0.0`. Nothing sets `engine-strict`. `package-lock.json` copies the root `engines` into `packages[""]`.

### Decision

Set `node: >=24.0.0` in both files and `npm: >=11.0.0` in the app package. Regenerate both lockfiles with npm 11.

### Consequences

`engines` claims only what CI tests. Contributors on older Node get a warning from `npm ci`, not a failure.

### Alternatives

- Keep `>=20.0.0`. Rejected: no job would test that floor any more.

## ADR 4: Bump the actions to `@v7` in this change

### Context

`actions/checkout@v4` and `actions/setup-node@v4` target Node 20; runs on `main` show "Node.js 20 is deprecated … being forced to run on Node.js 24". `upload-artifact@v4` targets it too. From v5 to v7: checkout and upload-artifact move to node24, checkout keeps credentials in a separate file and blocks fork checkouts under `pull_request_target`/`workflow_run`, and setup-node auto-caches when `packageManager` is set. All three need runner 2.327.1 or newer.

### Decision

Move all three actions to `@v7` in both workflows.

### Consequences

CI runs stop carrying the deprecation warning. No step uses checkout credentials, no workflow uses those two triggers, neither `package.json` sets `packageManager`, and `ubuntu-latest` is hosted, so none of the changes alters a job.

### Alternatives

- A separate change for the actions. Rejected: same cause, and this change would end with CI still flagging Node 20.
