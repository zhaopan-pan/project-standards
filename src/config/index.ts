import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createDefaultConfig, defaultConfig } from './defaults/index.ts';
import type { LoadedConfig, ProjectConfig, ProjectMode, ResolvedConfig, StrictConfig } from './types.ts';

export {
  baseOxlintRules,
  createDefaultConfig,
  createOxlintDefaultConfig,
  createPublintDefaultConfig,
  createVueTemplateLintDefaultConfig,
  defaultCommitfmtConfig,
  defaultConfig,
  defaultOxfmtConfig,
  defaultOxfmtIgnorePatterns,
  defaultOxlintGlobals,
  defaultOxlintIgnorePatterns,
  defaultPnpmWorkspace,
  defaultVueTemplateRules,
  libOxlintRules,
  strictTsOxlintRules,
  strictVueOxlintRules,
  strictVueTemplateRules,
  vueOxlintRules,
} from './defaults/index.ts';
export type {
  LoadedConfig,
  PnpmWorkspaceConfig,
  ProjectConfig,
  ProjectMode,
  PublintConfig,
  ResolvedConfig,
  StrictConfig,
  TypecheckConfig,
  VueTemplateLintConfig,
  VueTemplateRuleEntry,
} from './types.ts';

/**
 * 为项目配置文件提供字段类型和编辑器补全。
 * @param {ProjectConfig} config - 项目声明的覆盖项。
 * @returns {ProjectConfig} 原配置对象，供配置文件默认导出。
 */
export function defineConfig(config: ProjectConfig): ProjectConfig {
  return config;
}

/**
 * 判断值是否能作为普通配置对象按属性合并。
 * @param {unknown} value - 待检查的值。
 * @returns {boolean} 普通对象返回 true，同时将其缩窄为可按键读取的配置对象。
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

/**
 * 递归合并普通对象，标量、数组和规则元组由项目值整体替换。
 * @param {unknown} base - 当前字段的默认值。
 * @param {unknown} override - 当前字段的项目覆盖值，undefined 表示沿用默认值。
 * @returns {unknown} 合并后的字段值。
 */
function merge(base: unknown, override: unknown): unknown {
  if (!isObject(base) || !isObject(override)) return override === undefined ? base : override;

  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(override)])].map(key => [key, merge(base[key], override[key])])
  );
}

/**
 * 校验并规范化项目模式。
 * @param {unknown} value - 项目配置中声明的 mode 值。
 * @param {string} file - 配置文件路径，用于错误提示。
 * @returns {ProjectMode} 合法的项目模式。
 */
function resolveMode(value: unknown, file: string): ProjectMode {
  if (value === undefined) return 'lib';
  if (value === 'lib' || value === 'vue') return value;
  throw new Error(`${file} 的 mode 必须为 "lib" 或 "vue"，当前为 ${String(value)}。`);
}

/**
 * 校验并规范化严格模式配置。
 * @param {unknown} value - 项目配置中声明的 strict 值。
 * @param {string} file - 配置文件路径，用于错误提示。
 * @returns {Required<StrictConfig>} 规范化后的严格模式配置。
 */
function resolveStrict(value: unknown, file: string): Required<StrictConfig> {
  if (value === undefined) return { enable: false, vue: false };
  if (!isObject(value)) {
    throw new Error(`${file} 的 strict 必须为对象，包含 enable: boolean 与可选 vue?: boolean。`);
  }
  for (const key of Object.keys(value)) {
    if (key !== 'enable' && key !== 'vue') {
      throw new Error(`${file} 的 strict 包含未知配置项 ${key}（仅支持 enable、vue）。`);
    }
  }
  if (typeof value.enable !== 'boolean') {
    throw new Error(`${file} 的 strict.enable 必须为布尔值。`);
  }
  if (value.vue !== undefined && typeof value.vue !== 'boolean') {
    throw new Error(`${file} 的 strict.vue 必须为布尔值。`);
  }
  return {
    enable: value.enable,
    vue: value.vue ?? false,
  };
}

/**
 * 将布尔快捷开关规范化为对象形式，便于与默认配置深度合并。
 * @param {Record<string, unknown>} raw - 项目显式导出的覆盖对象。
 * @returns {Record<string, unknown>} 规范化后的覆盖对象副本。
 */
function normalizeOverrides(raw: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = { ...raw };
  if (typeof next.vueTemplateLint === 'boolean') {
    next.vueTemplateLint = { enabled: next.vueTemplateLint };
  }
  if (typeof next.publint === 'boolean') {
    next.publint = { enabled: next.publint };
  }
  return next;
}

/**
 * 从工作树根目录加载一份项目覆盖，并合并对应模式的内置默认值。
 * @param {string | URL} directory - 工作树根目录路径，或指向该目录的文件 URL。
 * @returns {Promise<LoadedConfig>} 同时包含生效配置和项目显式声明的覆盖项。
 * @throws {Error} 找到多个配置文件、默认导出无效或有未知顶层字段时抛出。
 */
export async function loadConfig(directory: string | URL): Promise<LoadedConfig> {
  const root = directory instanceof URL ? fileURLToPath(directory) : directory;
  const candidates = ['ts', 'mts', 'mjs']
    .map(extension => resolve(root, `project-standards.config.${extension}`))
    .filter(existsSync);
  const [file, duplicate] = candidates;
  if (duplicate) throw new Error(`发现多个 Project Standards 配置文件：${candidates.join(', ')}`);
  // 克隆规则树，防止调用方修改生效配置时污染包内默认值。
  if (!file) return { config: structuredClone(defaultConfig), overrides: {} };

  const module: { default?: unknown } = await import(pathToFileURL(file).href);
  const overrides = module.default;
  if (!isObject(overrides)) throw new Error(`${file} 必须默认导出配置对象。`);
  for (const key of Object.keys(overrides)) {
    if (!Object.hasOwn(defaultConfig, key)) {
      throw new Error(`${file} 包含未知配置项 ${key}。`);
    }
  }
  const mode = resolveMode(overrides.mode, file);
  const strict = resolveStrict(overrides.strict, file);
  const base = createDefaultConfig(mode, strict);
  const normalized = normalizeOverrides(overrides);
  return {
    config: merge(base, normalized) as ResolvedConfig,
    overrides: overrides as ProjectConfig,
  };
}
