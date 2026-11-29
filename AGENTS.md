<!-- openspec-steward:begin -->
## [OpenSpec change flow](https://github.com/codecicada/openspec-steward/blob/master/docs/change-flow.md)

From `/start-change` to `/stop-change`: explore -> propose -> apply -> open PR
-> verified green -> archive -> verify the apply -> merge when a human asks.
Artifacts follow `openspec/config.yaml`; this repository's own approval rules also bind.
<!-- openspec-steward:end -->

## Releases

Merging a fix does not release it: users get it only once a tagged GitHub
release ships the zip. [RELEASING.md](RELEASING.md) describes how.

After merging a pull request that changes shipped files (`talk_browser/appinfo/`,
`lib/`, `src/`, `templates/`, `l10n/` or `img/`), list what is still unreleased:

```bash
git fetch -q origin --tags
git log --oneline --first-parent "$(git describe --tags --abbrev=0 --match 'v*' origin/main)..origin/main" \
  -- talk_browser/appinfo talk_browser/lib talk_browser/src talk_browser/templates talk_browser/l10n talk_browser/img
```

Report the list and ask the human whether to cut a release, proposing the next
version: patch for fixes only, minor if a feature landed. Do not bump the
version in the fix's own pull request, and do not tag or publish without that
answer. A release is public.
