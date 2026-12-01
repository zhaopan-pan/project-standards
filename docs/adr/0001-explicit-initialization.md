# 通过显式命令初始化项目

使用者安装 `@huanwu/project-standards` 后，通过 `pstd init` 注册检查命令和仓库的 Git hooks。首次接入和新克隆的仓库使用同一条命令，避免依赖包管理器对生命周期脚本的执行许可。

使用者可运行 `pstd init --vscode` 创建或更新 `.vscode/settings.json`，为支持的语言补充 Oxfmt 作为默认格式化工具，并将已有的 Prettier 默认格式化设置迁移到 Oxfmt。命令报告迁移的设置，保存时是否格式化由使用者决定。

初始化同时补齐 package.json 中的 check 和 lint。check 运行 Oxlint、Oxfmt 的只读检查和 TypeScript 诊断。lint 单独运行 Oxlint。
