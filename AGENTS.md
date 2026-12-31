# Agent Instructions

## Project Overview

`@teckel/vue-colorful` is a Vue 3 color-picker component library written in strict TypeScript. It includes inline pickers, an optional dialog, color conversion utilities, and a separate Vite demo. Vue is the only runtime peer dependency; Vite and Vitest handle the library build and tests.

## Secrets Policy

- Do not expose credentials or other sensitive values in source code, examples, logs, or responses.
- Do not inspect or reproduce secret values from environment files.

## Coding Conventions

- Follow existing Vue 3 and TypeScript patterns; preserve strict type safety.
- Keep the package free of runtime dependencies beyond its Vue peer dependency.
- Follow YAGNI principles, and one-liner solutions.
- Reuse existing color parsing, conversion, picker, and accessibility behavior before adding parallel logic.
- Preserve public exports and documented behavior unless the request explicitly changes them.
- Keep changes focused. Avoid speculative dependencies, broad exception handling, silent fallbacks, and unrelated cleanup.

## Scope Control

- Implement only what the user asks; treat existing behavior as the contract.
- Understand and confirm reported problems before changing behavior to address them.
- Keep suggestions separate from implementation.
- Review the final diff for unrelated or unintended changes.

## Documentation

- Update `README.md` when a developer-facing change makes its guidance inaccurate or adds usage, configuration, or operational steps.
- Keep documentation changes aligned with the behavior they describe.

## Demo Sandbox

- Demo sandbox lives in `demo` folder. Uses Vite for build, TypeScript for type check. Dependencies installed separately from main library.
- Keep demo updated with library changes. Treat it as live integration showcase for public APIs and user-visible behavior.
- Add or update demo controls and examples when components gain props, events, formats, conversions, exports, or other behavior users need to discover.
- Keep demo state, labels, usage snippets, and generated code synchronized with library behavior. Remove stale examples when behavior or exports change.

## Validation

Use Node.js 24.17.0. From the repository root, run `nvm use` when using nvm. Install dependencies with `npm install` and `npm --prefix demo install` when setting up or when dependencies change.

For library changes, run the relevant checks:

```sh
npm test
npm run typecheck
npm run build
```

For demo changes, run its type check and build:

```sh
npm --prefix demo run typecheck
npm --prefix demo run build
```

The demo scripts build the library first. Run `git diff --check` before finishing.
