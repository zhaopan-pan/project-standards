# Project Standards

[English](./README.md) | [简体中文](./README.zh-CN.md)

One CLI for JavaScript and TypeScript projects that keeps Oxlint, Oxfmt, TypeScript checks, and Git commit validation on the same rules.

It replaces the usual combination of ESLint, Prettier, Husky, lint-staged, and commitlint with a single package and a single project config file.

Use one baseline across personal projects, company-internal projects, and monorepos. Customize only the rules that differ instead of maintaining separate tool configs in every repository.

## Quick start

```sh
pnpm add -D @huan-wu/project-standards
pnpm exec pstd init
pnpm check
```

`pstd init` adds `check` and `lint` scripts to `package.json`, registers the Git hooks, and cleans obsolete Oxlint config files from the repository. Run it again after cloning a repository to enable its hooks in the new worktree. If another tool already owns a hook, the command stops instead of overwriting it.

## Commands

| Command                                | Purpose                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------ |
| `pnpm check`                           | Run lint, format checks, TypeScript checks, and publint (in `lib` mode). |
| `pnpm lint`                            | Run Oxlint (plus lightweight Vue template ESLint in `vue` mode).         |
| `pnpm exec pstd format`                | Write Oxfmt changes.                                                     |
| `pnpm exec pstd format --check`        | Check formatting without writing files.                                  |
| `pnpm exec pstd typecheck`             | Run TypeScript / `vue-tsc` checks.                                       |
| `pnpm exec pstd publint`               | Run publint package export checks.                                       |
| `pnpm exec pstd commit-message <file>` | Validate a Git commit message.                                           |

## Project configuration

Add an optional config file at the repository root. Project values are merged over the built-in defaults; arrays replace the default values.

```ts
// project-standards.config.ts
import { defineConfig } from '@huan-wu/project-standards';

export default defineConfig({
  mode: 'vue',
  strict: {
    enable: true,
    vue: true,
  },
  oxlint: {
    ignorePatterns: ['coverage/**'],
  },
  oxfmt: {
    printWidth: 100,
  },
  typecheck: {
    projects: ['packages/*/tsconfig.json'],
  },
});
```

- `mode`: `'lib'` (TypeScript library, default) or `'vue'` (Vue 3 project with Oxlint Vue rules + zero-overlap Vue template ESLint rules).
- `strict`: Strict mode options:
  - `enable: boolean`: Elevates key TypeScript rules to strict mode (e.g. `typescript/no-explicit-any` becomes `error`).
  - `vue?: boolean`: Enables strict Vue rules (PascalCase component naming, block line limits, max props, max template depth, block order, component-filename matching, and template sparse array / constant condition checks).

Supported config names are `project-standards.config.ts`, `.mts`, or `.mjs`. TypeScript presets are also available:

```json
{
  "extends": "@huan-wu/project-standards/tsconfig/bundler.json"
}
```

Use `base.json` for general strict TypeScript settings, `bundler.json` for bundler-managed ESM code, `node.json` for Node.js code, `lib.json` for libraries, and `vue.json` for Vue 3 projects.

## Git hooks

On each commit, Project Standards:

1. Runs Oxlint on matching staged files.
2. Runs TypeScript checks when staged files affect a TS project.
3. Formats matching staged files with Oxfmt and re-stages them.
4. Validates the commit message with Commitfmt.

Formatting is limited to staged files, and ignored paths stay unchanged.

## VS Code

Optionally run:

```sh
pnpm exec pstd init --vscode
```

This sets Oxfmt as the default formatter for supported languages and points the Oxc extension at the package's config. Automatic formatting on save is left to your own editor preferences.

## Requirements

- Node.js 22.18 or later
- A Git repository
- TypeScript is required for type checking
