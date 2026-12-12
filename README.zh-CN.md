# Project Standards

[English](./README.md) | [简体中文](./README.zh-CN.md)

一个用于 JavaScript 和 TypeScript 项目的 CLI，把 Oxlint、Oxfmt、TypeScript 检查和 Git 提交校验统一到同一套规则中。

它用一个包和一个项目配置文件，替代通常分散的 ESLint、Prettier、Husky、lint-staged 和 commitlint 配置。

适用于个人多个项目、公司内部项目和 monorepo：先使用统一基础规则，再只覆盖项目之间确实不同的配置。

## 快速开始 

```sh
pnpm add -D @huan-wu/project-standards
pnpm exec pstd init
pnpm check
```

`pstd init` 会把 `check` 和 `lint` 写入 `package.json`，注册 Git 钩子，并清理旧的 Oxlint 配置。克隆新仓库后重新执行一次即可启用钩子。如果钩子已被其他工具接管，命令会停止而不是覆盖它。

## 命令

| 命令                                   | 用途                                                         |
| -------------------------------------- | ------------------------------------------------------------ |
| `pnpm check`                           | 运行 lint、格式检查、TypeScript 检查与 publint（lib 模式）。 |
| `pnpm lint`                            | 运行 Oxlint，Vue 模式下自动串联精简 Vue 模板 ESLint 校验。   |
| `pnpm exec pstd format`                | 用 Oxfmt 写入格式化结果。                                    |
| `pnpm exec pstd format --check`        | 只检查格式，不写入文件。                                     |
| `pnpm exec pstd typecheck`             | 运行 TypeScript / vue-tsc 检查。                             |
| `pnpm exec pstd publint`               | 运行 publint 发布产物规范检查。                              |
| `pnpm exec pstd commit-message <file>` | 校验一条 Git 提交信息。                                      |

## 项目配置

在仓库根目录添加可选配置文件。项目值会合并到内置默认值之上；数组会整体替换默认值。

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

- `mode`：`'lib'`（纯 TS 库，默认）或 `'vue'`（Vue 3 项目，自动开启 Oxlint Vue 插件与 Vue 模板 ESLint 补齐校验）。
- `strict`：严格模式配置，支持：
  - `enable: boolean`：开启后将 TypeScript 关键规则升级为严格模式（如 `typescript/no-explicit-any` 升为 `error`）。
  - `vue?: boolean`：开启 Vue 严格规则（模板组件大驼峰命名、选项大驼峰命名、单块最大行数、最大 props 数量、最大模板深度、块顺序、组件名与文件名匹配、模板稀疏数组与常量条件校验）。

支持 `project-standards.config.ts`、`.mts` 或 `.mjs`。也可以使用 TypeScript 预设：

```json
{
  "extends": "@huan-wu/project-standards/tsconfig/bundler.json"
}
```

`base.json` 提供通用的严格 TypeScript 配置；`bundler.json` 适合由打包器管理的 ESM 代码；`node.json` 适合 Node.js 代码；`lib.json` 适合库构建；`vue.json` 适合 Vue 3 项目。

## Git 钩子

每次提交时，Project Standards 会：

1. 用 Oxlint 检查匹配的暂存文件。
2. 当暂存改动影响 TS 项目时运行 TypeScript 检查。
3. 用 Oxfmt 格式化匹配的暂存文件，并重新暂存。
4. 用 Commitfmt 校验提交信息。

格式化只处理暂存文件，被忽略的路径保持不变。

## VS Code

可选执行：

```sh
pnpm exec pstd init --vscode
```

它会为支持的语言设置 Oxfmt 为默认格式化工具，并把 Oxc 扩展指向包内配置。是否在保存时自动格式化由使用者自己决定。

## 环境要求

- Node.js 22.18 或更高版本
- Git 仓库
- 类型检查需要安装 TypeScript
