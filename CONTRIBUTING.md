# Contributing to SkillBench

Start with a small example of a skill doing the wrong thing. A reproducible prompt and expected answer are useful contributions even before any code changes.

[Ask a question](https://github.com/allyxzs/skillbench/issues/1) · [First issues](https://github.com/allyxzs/skillbench/labels/good%20first%20issue) · [Help wanted](https://github.com/allyxzs/skillbench/labels/help%20wanted) · [Submit an issue](https://github.com/allyxzs/skillbench/issues/new/choose)

## Run the project

Use Node.js 24+ and npm. Fork the repository, clone your fork and create a topic branch. From the project root run

```sh
npm ci
npm run tour
npm test
```

Open `.skillbench/tour/report.html` and select **Inspect checks**. The failed candidate is intentional. For quick CLI edits use `npm run bench -- --help`. Run `npm run build` to refresh the compiled CLI. No API key is needed. The optional Docker steps live in the [CI workflow](.github/workflows/ci.yml).

## Choose a first task

| I want to… | Start here | Check the result |
| --- | --- | --- |
| Add a scenario | [examples](examples) | Use a unique ID and make every replay supply that ID. Try one wrong answer. |
| Improve a translation | [locales.ts](src/locales.ts) | Preserve the six columns. Switch locales at 360 px and desktop width. |
| Fix a check | [spec.ts](src/spec.ts) and [engine.ts](src/engine.ts) | Test valid, invalid and missing inputs in [tests](tests). |
| Improve a report | [report.html](src/report.html) | Open the generated HTML from disk. Test keyboard focus, filters and Escape. |

A safe place to experiment with a starter is a new directory inside the ignored output folder.

```sh
npm run bench -- init .skillbench/lab --example json
npm run bench -- run .skillbench/lab/suite.json --out .skillbench/lab/results
```

Edit the copy of `sample.json`, then run the second command again. Commit only the source, fixture or documentation changes you intend to share. Never post private model responses, real secrets or a database from a live run. Use a private security reporting channel for suspected vulnerabilities.

## Send a pull request

1. Search [existing issues](https://github.com/allyxzs/skillbench/issues) and coordinate on larger changes. Questions are welcome in any of the six report languages.
2. Keep one behavior change per pull request. Reproduce a bug with a failing test before fixing it. Use synthetic or loopback data for automation.
3. Run `npm run format`, `npm run build`, `npm test` and `npm run tour`. Review the diff for unrelated noise.
4. Explain the user-visible change, include verification steps and link the relevant issue. For UI work, include a screenshot using the demo fixtures.
5. Respond to review comments in the same thread. Be specific about behavior, respect contributors and leave personal information out of public discussions.

## Triage and releases

Maintainers can start with the issue forms. Use **bug** for reproducible failures, **enhancement** for proposals, **documentation** for guides and examples, and **question** for discussions. Add **good first issue** for bounded work with a clear test. Use **help wanted** when input from the community is valuable. Link duplicates to an existing thread before closing them.

The project targets small weekly releases when changes are ready. See [the release checklist](docs/releases.md) for versioning, checksums and recovery.
