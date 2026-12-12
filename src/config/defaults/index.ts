import type { ProjectMode, ResolvedConfig, StrictConfig } from '../types.ts';
import { defaultCommitfmtConfig } from './commitfmt.ts';
import { defaultOxfmtConfig } from './oxfmt.ts';
import { createOxlintDefaultConfig } from './oxlint.ts';
import { defaultPnpmWorkspace } from './pnpm-workspace.ts';
import { createPublintDefaultConfig } from './publint.ts';
import { createVueTemplateLintDefaultConfig } from './vue-eslint.ts';

export { defaultCommitfmtConfig } from './commitfmt.ts';
export { defaultOxfmtConfig, defaultOxfmtIgnorePatterns } from './oxfmt.ts';
export {
  baseOxlintRules,
  createOxlintDefaultConfig,
  defaultOxlintGlobals,
  defaultOxlintIgnorePatterns,
  libOxlintRules,
  strictTsOxlintRules,
  strictVueOxlintRules,
  vueOxlintRules,
} from './oxlint.ts';
export { defaultPnpmWorkspace } from './pnpm-workspace.ts';
export { createPublintDefaultConfig } from './publint.ts';
export { createVueTemplateLintDefaultConfig, defaultVueTemplateRules, strictVueTemplateRules } from './vue-eslint.ts';

/**
 * 按项目模式与严格模式构造完整的内置默认配置。
 * @param {ProjectMode} [mode='lib'] - 项目模式，默认纯 TS 库模式（lib）。
 * @param {StrictConfig} [strict] - 严格模式配置，默认关闭。
 * @returns {ResolvedConfig} 对应模式的完整默认配置。
 */
export function createDefaultConfig(
  mode: ProjectMode = 'lib',
  strict: StrictConfig = { enable: false, vue: false }
): ResolvedConfig {
  const resolvedStrict: Required<StrictConfig> = {
    enable: strict.enable,
    vue: strict.vue ?? false,
  };
  return {
    mode,
    strict: resolvedStrict,
    oxlint: createOxlintDefaultConfig(mode, resolvedStrict),
    oxfmt: structuredClone(defaultOxfmtConfig),
    vueTemplateLint: createVueTemplateLintDefaultConfig(mode, resolvedStrict),
    publint: createPublintDefaultConfig(mode),
    pnpmWorkspace: { ...defaultPnpmWorkspace },
    commitfmt: structuredClone(defaultCommitfmtConfig),
    // 从项目根 tsconfig.json 推断类型检查范围。
    typecheck: {},
    // 提交时将 lint 警告视为失败。
    denyWarnings: true,
    // 默认检查仓库，项目可缩小 lint 范围。
    lintPaths: ['.'],
  };
}

/** 供 CLI 与 Oxc 配置入口共享的内置默认规则（默认 lib 模式）。 */
export const defaultConfig: ResolvedConfig = createDefaultConfig('lib');
