import { isAbsolute, resolve, sep } from 'node:path';
import type { OxfmtConfig } from 'oxfmt';
import type { OxlintConfig } from 'oxlint';
import { loadConfig } from './index.ts';

interface FilePatterns {
  files: string[];
  excludeFiles?: string[];
}

/**
 * 将项目相对 glob 转换为 Oxc 可从包内入口匹配的绝对 glob。
 * @param {string} root - 接入项目的根目录。
 * @param {string[]} patterns - 项目声明的文件路径模式。
 * @returns {string[]} 以项目根目录为基准的 glob 列表。
 */
function rebaseGlobs(root: string, patterns: string[]): string[] {
  // 项目目录是字面量，避免目录名中的方括号和大括号被当成 glob。
  const prefix = root
    .split(sep)
    .join('/')
    .replace(/[[\]{}*?\\]/g, '\\$&');
  return patterns.map(pattern => (isAbsolute(pattern) ? pattern : `${prefix}/${pattern.replace(/^\.\//, '')}`));
}

/**
 * 避免包内入口改变覆盖项或格式关联的文件匹配范围。
 * @template T - 带有文件匹配模式的 Oxc 配置项。
 * @param {string} root - 接入项目的根目录。
 * @param {T} entry - 项目声明的覆盖项或文件关联。
 * @returns {T} 使用绝对 glob 的配置项。
 */
function rebaseFiles<T extends FilePatterns>(root: string, entry: T): T {
  const { files, excludeFiles } = entry;
  return {
    ...entry,
    files: rebaseGlobs(root, files),
    ...(excludeFiles && { excludeFiles: rebaseGlobs(root, excludeFiles) }),
  };
}

/**
 * 将项目内的 Oxlint 插件文件路径解析为绝对路径。
 * @param {string} root - 接入项目的根目录。
 * @param {ExternalPluginEntry[] | null | undefined} plugins - 项目配置中的插件引用。
 * @returns {ExternalPluginEntry[] | null | undefined} 调整路径后的插件引用。
 */
function rebasePlugins(root: string, plugins: OxlintConfig['jsPlugins']): OxlintConfig['jsPlugins'] {
  return (
    plugins?.map(plugin => {
      const specifier = typeof plugin === 'string' ? plugin : plugin.specifier;
      if (!/^\.\.?[/\\]/.test(specifier)) return plugin;
      const path = resolve(root, specifier);
      return typeof plugin === 'string' ? path : { ...plugin, specifier: path };
    }) ?? plugins
  );
}

/**
 * 将需要项目目录的 Oxlint 选项转换为可从包内加载的配置。
 * @param {string} root - 接入项目的根目录。
 * @param {OxlintConfig} config - 合并后的 Oxlint 配置或其 extends 项。
 * @returns {OxlintConfig} 包内入口交给 Oxlint 的配置。
 */
function rebaseLint(root: string, config: OxlintConfig): OxlintConfig {
  const { ignorePatterns: _ignorePatterns, extends: extensions, overrides, jsPlugins, ...options } = config;
  return {
    ...options,
    jsPlugins: rebasePlugins(root, jsPlugins),
    extends: extensions?.map(item => rebaseLint(root, item)),
    overrides: overrides?.map(override => ({
      ...rebaseFiles(root, override),
      jsPlugins: rebasePlugins(root, override.jsPlugins),
    })),
  };
}

/**
 * 将 Tailwind 配置中的文件路径解析为绝对路径。
 * @param {string} root - 接入项目的根目录。
 * @param {OxfmtConfig['sortTailwindcss']} option - 项目配置中的 Tailwind 选项。
 * @returns {OxfmtConfig['sortTailwindcss']} 调整路径后的 Tailwind 选项。
 */
function rebaseTailwind(root: string, option: OxfmtConfig['sortTailwindcss']): OxfmtConfig['sortTailwindcss'] {
  if (!option || typeof option !== 'object') return option;
  const { config, stylesheet } = option;
  return {
    ...option,
    ...(config && { config: resolve(root, config) }),
    ...(stylesheet && { stylesheet: resolve(root, stylesheet) }),
  };
}

/**
 * 从包内的 Oxlint 入口加载项目规则。项目排除项通过 CLI 的项目根配置应用。
 * @param {string} root - Oxc 启动时使用的接入项目根目录。
 * @returns {Promise<OxlintConfig>} 合并后的 Oxlint 配置。
 */
export async function loadOxlintConfig(root: string): Promise<OxlintConfig> {
  const { config } = await loadConfig(root);
  return rebaseLint(root, config.oxlint);
}

/**
 * 从包内的 Oxfmt 入口加载项目规则。项目排除项通过 CLI 的项目根配置应用。
 * @param {string} root - Oxc 启动时使用的接入项目根目录。
 * @returns {Promise<OxfmtConfig>} 合并后的 Oxfmt 配置。
 */
export async function loadOxfmtConfig(root: string): Promise<OxfmtConfig> {
  const { config } = await loadConfig(root);
  const { ignorePatterns: _ignorePatterns, overrides, associations, sortTailwindcss, ...options } = config.oxfmt;
  return {
    ...options,
    sortTailwindcss: rebaseTailwind(root, sortTailwindcss),
    associations: associations?.map(association => rebaseFiles(root, association)),
    overrides: overrides?.map(override => ({
      ...rebaseFiles(root, override),
      options: override.options && {
        ...override.options,
        sortTailwindcss: rebaseTailwind(root, override.options.sortTailwindcss),
      },
    })),
  };
}
