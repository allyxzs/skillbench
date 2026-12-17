# Changelog

## 0.2.0

### Try a regression in one command

- Run `tour` with Node 24 or later. The synthetic benchmark compares 24 results with a second run and identifies one changed answer. The tutorial succeeds when the regression gate correctly rejects the change.
- Open the standalone report and inspect the previous and current responses side by side. The comparison is available in all six report languages.
- Copy one of three editable starter suites with `init --example greeting`, `init --example triage` or `init --example json`. The CLI checks for conflicting files before copying.
- Use the prebuilt CLI tarball, offline report and SHA-256 checksums from the release assets.
- Join the community thread, choose a starter task or contribute a replay through the new issue forms and contribution guide.

Existing suites keep their scoring and exit codes. Reports can now include previous outputs for regressions and fixes. Check both runs for sensitive content before sharing.

## 0.1.0

Initial source version with Markdown discovery, replay, HTTP and Docker targets, test assertions, regression checks, SQLite history, six report locales, SVG badges and GitHub Actions.
