# 工具配置由规范包提供

Oxc 的两个配置入口随包发布，由 `loadConfig` 合并项目覆盖。`init --vscode` 将 VS Code 配置路径指向包内入口。包内入口将文件覆盖映射到工作树目录，以保留 Blog 的 Service Worker 等路径覆盖。

Oxc 的 `ignorePatterns` 以其配置文件所在目录为基准。CLI 和 Git 钩子使用临时根配置，让 Oxc 原生处理项目声明的排除项。项目只需在 Project Standards 配置中维护这些规则。初始化会清理旧版本同步到编辑器忽略文件中的区块。

Commitfmt 1.3.0 从 Git 根目录查找 TOML，而且直接运行在 linked worktree 时不能发现仓库。仅为单条信息校验创建空的临时 Git 仓库并通过 stdin 输入消息。初始化临时仓库前，从子进程环境移除 Git 的仓库变量。取真实仓库里的注释符和 trailer 分隔符用于解析。
