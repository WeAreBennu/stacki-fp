# Pull Request Workflow

## Standard Workflow for Issues

When working on GitHub issues, follow this workflow to ensure proper linking between PRs and issues:

### 1. Create Branch from Issue

```bash
# Branch naming: issue-{number}-{short-description}
git checkout -b issue-47-database-schema-migrations
```

### 2. Make Changes and Commit

Use conventional commit format:

```bash
git commit -m "feat: implement database schema and migrations system

Implements Issue #47 - Database Schema & Migrations Setup

Changes:
- List of changes
- ...

Closes #47

"
```

### 3. Push Branch

```bash
git push -u origin issue-47-database-schema-migrations
```

### 4. Create Pull Request

**IMPORTANT**: Include `Closes #<issue-number>` in the PR body to automatically close the issue when the PR is merged.

```bash
gh pr create \
  --title "feat: implement database schema and migrations system" \
  --body "$(cat <<'EOF'
## Summary
Brief description of changes

## Related Issue
Closes #47

## Changes
- List of changes
- ...

## Test Coverage
- Tests added/updated
- All tests passing

## Checklist
- [x] Code follows project style guidelines
- [x] Tests added and passing
- [x] Documentation updated
- [x] Conventional commit format used

EOF
)" \
  --base main \
  --head issue-47-database-schema-migrations
```

### 5. Merge Pull Request

```bash
# Squash merge (recommended for clean history)
gh pr merge <pr-number> --squash --delete-branch

# Or merge commit (preserves all commits)
gh pr merge <pr-number> --merge --delete-branch
```

### 6. Update Local Main

```bash
git checkout main
git pull
```

## Key Points

### Automatic Issue Closing

When you include `Closes #<issue-number>` in the PR body:
- GitHub automatically links the PR to the issue
- When the PR is merged, the issue is automatically closed
- The issue shows which PR closed it

### Keywords that Close Issues

Use any of these keywords in the PR body:
- `Closes #<issue-number>`
- `Fixes #<issue-number>`
- `Resolves #<issue-number>`

Multiple issues can be closed:
```
Closes #47
Fixes #48
Resolves #49
```

### Branch Naming Convention

```
issue-{number}-{short-kebab-case-description}
```

Examples:
- `issue-47-database-schema-migrations`
- `issue-48-user-authentication`
- `issue-49-form-validation`

### Commit Message Format

Follow conventional commits:

```
<type>: <description>

<body>

Closes #<issue-number>

```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `test`: Test additions/changes
- `refactor`: Code refactoring
- `chore`: Maintenance tasks
- `style`: Code style changes (formatting, etc.)

## Workflow Checklist

Before creating a PR:

- [ ] Branch named `issue-{number}-{description}`
- [ ] All changes committed with conventional commit format
- [ ] Tests added/updated and passing
- [ ] Documentation updated
- [ ] No emojis or em-dashes in code/docs
- [ ] No AI attribution (no "Generated with ..." lines or AI `Co-Authored-By` trailers) in commits, PRs or issues
- [ ] Code follows AGENTS.md guidelines
- [ ] Branch pushed to origin

When creating PR:

- [ ] PR title follows conventional commit format
- [ ] PR body includes `Closes #<issue-number>`
- [ ] PR body includes summary of changes
- [ ] PR body includes test coverage details
- [ ] PR body includes checklist
- [ ] Base branch is `main`
- [ ] Head branch is `issue-{number}-{description}`

After PR is merged:

- [ ] Issue is automatically closed
- [ ] Branch is deleted (use `--delete-branch` flag)
- [ ] Local main is updated (`git checkout main && git pull`)

## Example Complete Workflow

```bash
# 1. Create branch
git checkout -b issue-47-database-schema-migrations

# 2. Make changes and commit
git add -A
git commit -m "feat: implement database schema and migrations system

Implements Issue #47

Closes #47

"

# 3. Push branch
git push -u origin issue-47-database-schema-migrations

# 4. Create PR
gh pr create \
  --title "feat: implement database schema and migrations system" \
  --body "Closes #47" \
  --base main \
  --head issue-47-database-schema-migrations

# 5. Merge PR (after review)
gh pr merge <pr-number> --squash --delete-branch

# 6. Update local main
git checkout main
git pull
```

## Troubleshooting

### Issue Not Closing Automatically

If the issue doesn't close when the PR is merged:
1. Check that `Closes #<issue-number>` is in the PR body (not just the commit message)
2. Ensure the issue number is correct
3. Manually close the issue with a comment referencing the PR

### Branch Not Deleted

If the branch wasn't deleted:
```bash
# Delete local branch
git branch -d issue-47-database-schema-migrations

# Delete remote branch
git push origin --delete issue-47-database-schema-migrations
```

## Releases and Versioning

Full versioning rules (what bumps major/minor/patch, how the wiki Changelog and
root `CHANGELOG.md` relate) are documented on the wiki's
[Versioning and Releases](https://github.com/WeAreBennu/stacki-fp/wiki/Versioning-and-Releases)
page. This section is the practical how-to for cutting one.

### When to tag a release

Tag a release at a delivery or payment milestone, not on every merged PR.
Confirm the cutoff commit with the user before tagging; do not infer it from
commit dates alone.

### Steps

1. Confirm the cutoff commit and the version number (semver `vMAJOR.MINOR.PATCH`)
   with the user. Never choose the bump yourself.
2. Add a new `## [vX.Y.Z] - YYYY-MM-DD` section to the top of `CHANGELOG.md`,
   grouped into `### Added`, `### Changed`, `### Fixed`. Summarize for QP from
   the wiki Changelog lines and merged PRs since the last tag; do not paste raw
   commit messages.
3. Open a PR with the `CHANGELOG.md` update (and any related wiki/doc changes)
   and get it merged to `main` first.
4. Tag the merged commit on `main`:

```bash
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
```

5. Create the GitHub release from that tag, with release notes copied from the
   new `CHANGELOG.md` section (not GitHub's auto-generated notes):

```bash
gh release create v0.1.0 --title "v0.1.0" --notes-file <path-to-notes>
```

### Rules for agents

- Never create, move, or delete a git tag or GitHub release unless the user
  explicitly asks for that release in the current session.
- Never retag or re-push an existing tag. If a tag was cut wrong, ask the user
  before doing anything; do not delete it unilaterally.
- Never pick the version bump (major/minor/patch) yourself; ask.
- A published release's `CHANGELOG.md` section is never rewritten. New changes
  go in a new section at the top, under the next version.
- No AI/tool attribution in `CHANGELOG.md`, release notes, or anywhere else in
  the repo.

## References

- [GitHub: Linking a pull request to an issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/linking-a-pull-request-to-an-issue)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub CLI: gh pr create](https://cli.github.com/manual/gh_pr_create)
