# Shipping SkillBench

[Published builds](https://github.com/allyxzs/skillbench/releases) · [Changelog](../CHANGELOG.md) · [CI runs](https://github.com/allyxzs/skillbench/actions/workflows/ci.yml)

Review pending changes each Friday. Aim for one small release in weeks with ready changes. A version bump is the publication decision. The workflow does not invent version numbers or republish an existing release.

1. Review behavioral changes. Use a patch for compatible fixes, a minor version for new capabilities and explicitly document any migration.
2. Run `npm version patch --no-git-tag-version` (or choose the appropriate increment). Add a matching `## x.y.z` section to `CHANGELOG.md`. Update the README if the command or runtime changed.
3. On Linux, run `npm ci && npm test && bash scripts/pack.sh`. Check the example HTML, the two starter commands and the contents of the tarball. Inspect the diff for credentials or user data.
4. Merge the reviewed version into `main`. CI builds and tests the CLI, tests Docker, exercises the packaged CLI in an empty directory and prepares checksums. The release job has write permission only on the original repository's main branch. It downloads the tested files, checks that the commit is current and publishes a new tag and release if absent.
5. Check the release notes and assets. The new release includes a tarball, a standalone synthetic report and SHA-256 checksums. The last job step tries the published command. No npm registry credentials are needed.

The Friday check runs at 15:17 UTC. Pushes run immediately. A maintainer can also run **SkillBench CI** manually on main to retry an unpublished version. If a published build is defective, document the problem and ship a new patch. Do not silently replace an existing release.

## Check a download

Download all three assets into a clean directory and run `sha256sum -c SHA256SUMS`. On macOS use `shasum -a 256 -c SHA256SUMS`. To use the local archive, run `npx --yes file:./skillbench.tgz tour` from that directory.
