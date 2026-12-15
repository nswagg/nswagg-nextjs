# Security Remediation Plan

## December 13, 2026 update

Authenticated GitHub checks found 12 open Dependabot alerts against `v2.0` at
`a9ec76c`, the commit also recorded by Vercel's latest GitHub Production
deployment. The starting application tree on `codex/night-notebook` matches
that commit. The local npm audit also flagged Zod and additional advisory
coverage for the affected tooling packages.

| Priority | Finding | Local remediation |
| --- | --- | --- |
| Immediate | Nine Next.js alerts (#138–146), including two critical findings and one high severity finding | Pin Next.js and its lint config to 16.5.1. Disable SVG image optimization and keep the site's SVG branding served as static files. |
| This pass | Two `cross-spawn` alerts (#147, #149), one `minimatch` alert (#148), and additional tooling advisories from npm | Resolve `cross-spawn` 7.1.2, `minimatch` 11.0.13 through `typescript-eslint`, and Zod 4.6.7 in the lockfile. The older `minimatch` 3.1.5 used by other lint packages is outside the open alert's range. |
| This pass | Expired CI exception for a withdrawn Braces advisory | Remove the exception and require a complete online audit with zero findings at all severities. |

1. Validate the lockfile with a clean install, production and full audits, lint,
   a production build, and smoke tests on both server entry points. Check the
   homepage and legacy route layouts at phone and desktop widths. Verify
   images, video playback, the NASA legend and both Mapbox experiences.
2. Review a Vercel preview with production-equivalent Mapbox configuration.
   After approval, integrate into `v2.0`, confirm the Vercel deployment serves
   that SHA, and recheck Dependabot after GitHub rescans the default branch.
3. Review the announced December 15 Next.js security release when it ships
   and apply the patched 16.5.x version with the same checks. Keep the full
   audit in CI and review whether GitHub's security update PRs are enabled.
4. Confirm whether the separate GitHub Pages URL is still used. Pages is
   enabled, its latest three workflow runs failed, and its public URL returned
   404. Review that workflow independently to preserve any secondary deployment
   the site still needs.
5. Test a report-only Content Security Policy in preview before enforcing one.
   The live homepage already has HSTS and the four application security headers.
   Exercise Mapbox frames and workers, the YouTube thumbnails, and local media
   under the candidate policy. Compare the preview's loading and responsiveness
   with production before promoting any policy change.

ESLint 9 is end of support. The current React, import, and JSX accessibility
plugin peer ranges still stop at ESLint 9. Revisit the lint stack once compatible
releases are available.

Local validation passed for the clean install, full and production audits (zero
known findings), audit-policy tests, lint, dependency tree, production build,
and both server smoke suites. Headless Chrome passed at 320px and 1280px on the
homepage, Meal Prep, and NASA, including the carousel, static SVG branding,
gameplay playback, and the mobile NASA legend. The smoke suite covered all four
routes. The interactive `/cfagis` map and NASA's externally hosted map content
still need a Vercel preview check with production-equivalent configuration.
This pass has not been deployed.

[Dependabot alerts](https://github.com/nswagg/nswagg-nextjs/security/dependabot) ·
[Next.js 16.5.1](https://github.com/vercel/next.js/releases/tag/v16.5.1) ·
[Withdrawn Braces advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) ·
[December security release notice](https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026)

## Historical plan

## Purpose

Track discovery, decisions, and verification for the Dependabot remediation work. This document intentionally separates the Next.js 16 major upgrade from remaining dependency fixes.

## Current snapshot

- GitHub Dependabot: 40 open alerts, 48 closed alerts.
- `next` accounts for 22 open alerts and is the first remediation target.
- Dependabot security update pull requests are paused by GitHub until a Dependabot pull request is merged or update settings change.
- Current resolved framework package: `next@15.5.20`.
- Latest stable Next.js checked during discovery: `16.3.3`.
- Local Node: `22.17.1`; CI Node: `20`; both meet Next.js 16's Node 20.9 minimum.
- Production domain: `www.nswagg.com` serves from Vercel, verified by public response headers and deployed-page footer.
- Vercel production branch: `v2.0`; current Vercel build runtime: Node 22.
- Previous Next.js 16 preview failed before application compilation because Next 16 selected Turbopack while `next.config.js` declared a `webpack` configuration.

## Discovery findings

| Area | Evidence | Migration impact |
| --- | --- | --- |
| Custom server | `server.js` creates and prepares a Next server, sets response headers, and has two custom route handlers. | Smoke-test production server startup and both custom routes after upgrade. |
| Webpack configuration | `next.config.js` has a custom `webpack` function, currently pass-through. | Next.js 16 defaults to Turbopack; preserve Webpack for first build or remove this no-op configuration after validating no behavior depends on it. |
| Lint script | `package.json` runs `next lint`. | Next.js 16 removes this command; replace with an explicit ESLint CLI command. |
| Static deployment workflow | `.github/workflows/nextjs.yml` builds then runs `next export` for GitHub Pages. | Clarify whether GitHub Pages remains deployed target; a custom Node server cannot run on GitHub Pages, and export behavior must be validated independently. |
| Runtime APIs | Initial source scan found no `cookies()`, `headers()`, `draftMode()`, `params`, or `searchParams` usage. | Re-scan after merge/rebase; Next.js 16 removes synchronous request API compatibility. |
| Image handling | Root `sharp@0.32.6`; Next also supplies an optional newer `sharp`. | Update root `sharp` separately; a Next upgrade alone does not fix root alert exposure. |

## Remediation sequence

### Phase 1: Confirm deployment model

1. Production domain is confirmed on Vercel; inspect Vercel project configuration before the upgrade.
2. Confirm whether GitHub Pages remains a required secondary deployment or is a legacy workflow.
3. If GitHub Pages remains supported, verify static export requirements and ensure server-only behavior is not required there.

**Exit condition:** one documented production deployment path and matching build command.

### Phase 2: Next.js 16 compatibility branch

1. Upgrade `next` and `eslint-config-next` together to an advisory-supported Next.js 16 version.
2. Keep React and React DOM at compatible versions; current React 19.2 line meets Next 16 peer requirements.
3. Replace `next lint` with ESLint CLI.
4. Fix the confirmed prior preview failure: explicitly select Webpack for the first Next 16 build, or remove only the proven no-op Webpack hook. Do not migrate Webpack behavior and framework version in the same unreviewed step.
5. Regenerate `package-lock.json` using supported Node and npm versions.
6. Validate local production build, custom server startup, `/a`, `/b`, image rendering, route navigation, and deployment build.

**Exit condition:** build and production smoke checks pass; all Next-related alerts are rechecked in GitHub.

### Phase 3: Remaining dependency remediation

1. Update root `sharp` and `postcss` using exact fixed versions from their alerts.
2. Inspect dependency paths for `brace-expansion`, `js-yaml`, and `nanoid` with `npm ls`.
3. Prefer upstream package upgrades. Add narrow `overrides` only when an upstream package has no compatible fixed release.
4. Re-run `npm audit`, `npm ls`, build, and deployment verification.

**Exit condition:** every remaining alert is marked fixed, intentionally deferred with a documented reason, or lacks an upstream patch.

## Required validation

- `npm audit`
- `npm ls next sharp postcss brace-expansion js-yaml nanoid --all --omit=optional`
- `npm run build`
- Production server smoke test for `/`, `/a`, and `/b`
- GitHub Pages or Vercel deployment build, according to confirmed deployment model
- Final Dependabot alert review

## Decision log

| Date | Decision | Reason | Owner |
| --- | --- | --- | --- |
| 2026-08-25 | Start with Next.js 16 discovery and compatibility work. | 22 open alerts are attributed to `next`; highest remediation leverage. | Pending |
| 2026-08-25 | Keep Next 16 work separate from other package fixes. | Major framework behavior must remain independently reviewable. | Pending |
| 2026-08-25 | Treat Vercel as current production hosting. | `www.nswagg.com` responds from Vercel; GitHub Pages has not yet been confirmed as a required deployment. | Verified |
| 2026-08-25 | Treat the existing Webpack hook as the first Next 16 blocker. | Vercel's prior Next 16 preview failed because Turbopack detected the `webpack` configuration. | Verified |

## Open questions

1. Is GitHub Pages a required secondary deployment or a legacy workflow to retire?
2. Should the pass preserve Webpack for compatibility or remove the no-op hook after verification?
3. May Dependabot be resumed after remediation, or should it remain paused?

## October 2, 2026 dependency uplift

The August snapshot above is historical. Current discovery, package removals,
the recursive remediation loop, and validation results are tracked in
[DEPENDENCY_UPLIFT.md](./DEPENDENCY_UPLIFT.md). This pass preserves the original
plan and distinguishes local npm findings from default-branch Dependabot alerts.
