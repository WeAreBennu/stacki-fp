# Issue Tracker

Issues for this repo live in **GitHub Issues** on `WeAreBennu/stacki-fp`.

## Workflow

Skills that create or update issues use the `gh` CLI:

- `gh issue create` to open new issues
- `gh issue edit` to update existing issues
- `gh issue list` to query issues
- `gh issue view` to read issue details

## PRs as a request surface

**Disabled.** External PRs are not automatically triaged as issues. If you want to enable this, set the flag below to `true` and skills will treat incoming PRs as triage candidates.

```yaml
prs_as_request_surface: false
```

## Labels

GitHub labels are used for issue management. The repo may define custom labels; skills will create labels as needed if they don't exist.
