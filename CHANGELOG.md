# Changelog

## Unreleased

### Announce scenario filter result counts to screen readers

Thanks to @sapeyasapeya-create for the first external contribution to SkillBench.

- Filtering or searching scenarios in the HTML report now shows a localized count of visible scenarios in a polite live region, without moving keyboard focus.
- The count message is available in all six report languages.

## 0.3.0

### Accept multiple exact answers with `anyOf`

thanks to @cfai_____ on Threads for the feedback that inspired anyOf.

- Use `{ "type": "anyOf", "value": ["bug", "defect"] }` to accept either complete answer. Matching follows `equals` and remains case-sensitive.
- Invalid or empty lists stop suite loading with a message that names the scenario.
- Failed checks show the accepted responses alongside the actual output in the HTML report. The JSON report preserves each option as a separate string.

Existing checks keep their behavior. All other checks in the scenario must still pass.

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
