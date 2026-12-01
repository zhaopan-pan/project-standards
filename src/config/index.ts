import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defaultConfig } from './defaults.ts';
import type { LoadedConfig, ProjectConfig, ResolvedConfig } from './types.ts';

export { defaultConfig } from './defaults.ts';
export type { LoadedConfig, ProjectConfig, ResolvedConfig, TypecheckConfig } from './types.ts';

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
 * 从工作树根目录加载一份项目覆盖，并合并内置默认值。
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
  return { config: merge(structuredClone(defaultConfig), overrides) as ResolvedConfig, overrides };
}
