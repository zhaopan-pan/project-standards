import type { OxfmtConfig } from 'oxfmt';
import type { OxlintConfig } from 'oxlint';

/** 项目预设模式：纯 TS 库（lib）或 Vue 3 项目（vue）。 */
export type ProjectMode = 'lib' | 'vue';

/** 严格模式配置。 */
export interface StrictConfig {
  /** 是否开启严格模式（将 TS 关键规则升级为 error，例如 no-explicit-any）。 */
  enable: boolean;
  /** 是否开启 Vue 的严格规则。 */
  vue?: boolean;
}

/** Commitfmt 配置中可写入 TOML 的值。 */
type TomlValue = string | number | boolean | TomlValue[] | { [key: string]: TomlValue };
type CommitfmtConfig = Record<string, TomlValue>;

/** 声明检查哪些 TS 项目，或由哪个框架命令接管类型检查。 */
export interface TypecheckConfig {
  /** 从仓库根目录解析。缺省时使用根 tsconfig.json。 */
  projects?: string[];
  /** 指定框架自己的类型检查命令和参数。 */
  command?: [string, ...string[]];
}

/** Vue 模板 ESLint 补充校验规则值。 */
export type VueTemplateRuleEntry = 'off' | 'warn' | 'error' | 0 | 1 | 2 | [string | number, ...unknown[]];

/** Vue 模板 ESLint 补充校验配置（仅扫描 .vue 文件，与 Oxlint/Oxfmt 零重叠）。 */
export interface VueTemplateLintConfig {
  /** 是否开启 Vue 模板 ESLint 校验。 */
  enabled?: boolean;
  /** 覆盖或追加 eslint-plugin-vue 模板规则。 */
  rules?: Record<string, VueTemplateRuleEntry>;
  /** 额外忽略的 glob 路径。 */
  ignorePatterns?: string[];
}

/** publint 产物导出规范检查配置。 */
export interface PublintConfig {
  /** 是否开启 publint 检查。 */
  enabled?: boolean;
  /** 将警告视为错误。 */
  strict?: boolean;
  /** 输出消息级别：suggestion | warning | error。 */
  level?: 'suggestion' | 'warning' | 'error';
  /** 是否对 private: true 的包也强制运行 publint。 */
  checkPrivate?: boolean;
}

/** pnpm 12 pnpm-workspace.yaml 配置（供应链安全与工作区策略）。 */
export interface PnpmWorkspaceConfig {
  /** Monorepo 子包路径列表，单仓项目可省略。 */
  packages?: string[];
  /** 新发布依赖的最小冷却时间（分钟），用于防供应链投毒。 */
  minimumReleaseAge?: number;
  /** 豁免冷却时间检查的包列表。 */
  minimumReleaseAgeExclude?: string[];
  /** 依赖信任度降级策略。 */
  trustPolicy?: 'no-downgrade' | 'off';
  /** 豁免信任度策略检查的包列表。 */
  trustPolicyExclude?: string[];
  /** 禁止传递依赖使用 git/tarball 等非标准源。 */
  blockExoticSubdeps?: boolean;
  /** 允许或拒绝执行构建脚本（postinstall 等）的依赖映射（pnpm 11/12 标准字段）。 */
  allowBuilds?: Record<string, boolean | string>;
  /** 允许透传其他 pnpm 12 pnpm-workspace.yaml 字段。 */
  [key: string]: unknown;
}

/** 允许使用项目覆盖的规范项。 */
export interface ProjectConfig {
  /** 项目模式：lib（纯 TS 库，默认）或 vue（Vue 3 项目）。 */
  mode?: ProjectMode;
  /** 严格模式配置（支持 enable 与可选 vue 严格规则开关）。 */
  strict?: StrictConfig;
  /** 默认 Oxlint 规则的覆盖项。 */
  oxlint?: OxlintConfig;
  /** 默认 Oxfmt 选项的覆盖项。 */
  oxfmt?: OxfmtConfig;
  /** Vue 模板 ESLint 补充校验开关或配置（vue 模式默认开启，lib 模式默认关闭）。 */
  vueTemplateLint?: boolean | VueTemplateLintConfig;
  /** publint 发布产物规范检查开关或配置（lib 模式默认开启，vue 模式默认关闭）。 */
  publint?: boolean | PublintConfig;
  /** pnpm 12 pnpm-workspace.yaml 默认配置，false 表示 init 时不生成/修改。 */
  pnpmWorkspace?: PnpmWorkspaceConfig | false;
  /** 默认 Commitfmt 规则的覆盖项。 */
  commitfmt?: CommitfmtConfig;
  /** 项目类型检查设置，false 跳过。 */
  typecheck?: TypecheckConfig | false;
  /** lint 有警告时返回失败。 */
  denyWarnings?: boolean;
  /** 手动运行 lint 时的默认检查范围。 */
  lintPaths?: string[];
}

/** 合并默认值后的生效配置。 */
export interface ResolvedConfig {
  mode: ProjectMode;
  strict: Required<StrictConfig>;
  oxlint: OxlintConfig;
  oxfmt: OxfmtConfig;
  vueTemplateLint: Required<VueTemplateLintConfig>;
  publint: Required<PublintConfig>;
  pnpmWorkspace: PnpmWorkspaceConfig | false;
  commitfmt: CommitfmtConfig;
  typecheck: TypecheckConfig | false;
  denyWarnings: boolean;
  lintPaths: string[];
}

/** 保留合并后的规则和项目显式声明的覆盖项。 */
export interface LoadedConfig {
  /** 默认值与项目覆盖合并后的配置。 */
  config: ResolvedConfig;
  /** 项目配置文件中显式声明的覆盖。 */
  overrides: ProjectConfig;
}
