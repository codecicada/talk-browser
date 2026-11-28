## 1. Create Workflow File

- [ ] 1.1 Create `.github/workflows/` directory in the repository root
- [ ] 1.2 Create `.github/workflows/ci.yml` with workflow name and trigger configuration (push to main/master, pull_request targeting main/master)

## 2. Configure Lint Job

- [ ] 2.1 Add `lint` job with `ubuntu-latest` runner and `defaults.run.working-directory` set to `talk_browser/`
- [ ] 2.2 Add checkout step using `actions/checkout@v4`
- [ ] 2.3 Add Node.js 20 setup step using `actions/setup-node@v4` with npm caching
- [ ] 2.4 Add `npm ci` step to install dependencies
- [ ] 2.5 Add `npm run lint` step to execute ESLint

## 3. Configure Build Job

- [ ] 3.1 Add `build` job with `ubuntu-latest` runner and `defaults.run.working-directory` set to `talk_browser/`
- [ ] 3.2 Configure build job to only run on `pull_request` events (use `if: github.event_name == 'pull_request'` or separate trigger scoping)
- [ ] 3.3 Add checkout step using `actions/checkout@v4`
- [ ] 3.4 Add Node.js 20 setup step using `actions/setup-node@v4` with npm caching
- [ ] 3.5 Add `npm ci` step to install dependencies
- [ ] 3.6 Add `npm run build` step to verify webpack production build

## 4. Verify and Validate

- [ ] 4.1 Verify both jobs have no `needs` dependency on each other (parallel execution)
- [ ] 4.2 Validate the YAML syntax is correct (e.g. `actionlint` or manual review)
- [ ] 4.3 Push branch and open a test PR to confirm both status checks appear and pass

## 5. QA Testing

- [ ] 5.1 Push the workflow file to a branch and verify GitHub Actions triggers
- [ ] 5.2 Verify the lint job runs and reports ESLint results
- [ ] 5.3 Verify the build job runs and completes the webpack production build
- [ ] 5.4 Create a PR and verify both jobs run on the pull request

## 6. Version Bump

- [ ] 6.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [ ] 6.2 Ensure `package.json` version matches `appinfo/info.xml`
