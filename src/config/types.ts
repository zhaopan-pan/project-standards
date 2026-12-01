import type { OxfmtConfig } from 'oxfmt';
import type { OxlintConfig } from 'oxlint';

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

/** 允许使用项目覆盖的规范项。 */
export interface ProjectConfig {
  /** 默认 Oxlint 规则的覆盖项。 */
  oxlint?: OxlintConfig;
  /** 默认 Oxfmt 选项的覆盖项。 */
  oxfmt?: OxfmtConfig;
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
export type ResolvedConfig = Required<ProjectConfig>;

/** 保留合并后的规则和项目显式声明的覆盖项。 */
export interface LoadedConfig {
  /** 默认值与项目覆盖合并后的配置。 */
  config: ResolvedConfig;
  /** 项目配置文件中显式声明的覆盖。 */
  overrides: ProjectConfig;
}
