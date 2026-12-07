import { statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { Linter } from 'eslint';
import { defaultVueTemplateRules } from '../config/defaults/vue-eslint.ts';
import type { LoadedConfig } from '../config/index.ts';

/**
 * 过滤出可能包含 .vue 文件的目标路径；若显式传入了非 .vue 文件则返回空数组以零开销跳过。
 * @param {string} root - Git 工作树根目录。
 * @param {string[]} targets - 待检查的文件或目录列表。
 * @returns {string[]} 供 ESLint 扫描的相对或绝对目标路径列表。
 */
function resolveVueTargets(root: string, targets: string[]): string[] {
  const result: string[] = [];
  for (const target of targets) {
    const full = resolve(root, target);
    const stat = statSync(full, { throwIfNoEntry: false });
    if (!stat) {
      if (target.endsWith('.vue')) result.push(target);
      continue;
    }
    if (stat.isDirectory()) {
      const rel = relative(root, full).replace(/\\/g, '/');
      result.push(rel ? `${rel}/**/*.vue` : '**/*.vue');
    } else if (full.endsWith('.vue')) {
      result.push(full);
    }
  }
  return result;
}

/**
 * 仅对 .vue 文件运行精简版 ESLint（eslint-plugin-vue 模板规则），补齐 Oxlint 对 Vue 模板校验的短板。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 当前生效配置。
 * @param {string[]} paths - 指定检查路径，空数组使用配置中的 lintPaths。
 * @returns {Promise<number>} 校验退出码，通过或无匹配 .vue 文件时为 0。
 */
export async function runVueTemplateLint(root: string, loaded: LoadedConfig, paths: string[]): Promise<number> {
  const options = loaded.config.vueTemplateLint;
  if (!options.enabled) return 0;

  const rawTargets = paths.length ? paths : loaded.config.lintPaths;
  const targets = resolveVueTargets(root, rawTargets);
  if (!targets.length) return 0;

  const start = performance.now();
  const [{ ESLint }, pluginVueModule, vueParserModule, tsParserModule] = await Promise.all([
    import('eslint'),
    import('eslint-plugin-vue'),
    import('vue-eslint-parser'),
    import('@typescript-eslint/parser'),
  ]);
  const pluginVue = (pluginVueModule.default ?? pluginVueModule) as unknown as Record<string, unknown>;
  const vueParser = vueParserModule.default ?? vueParserModule;
  const tsParser = tsParserModule.default ?? tsParserModule;

  const ignores = ['**/node_modules/**', '**/dist/**', ...(loaded.config.oxlint.ignorePatterns ?? []), ...options.ignorePatterns];
  const rules: Linter.RulesRecord = {
    ...(defaultVueTemplateRules as Linter.RulesRecord),
    ...(options.rules as Linter.RulesRecord),
  };

  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: true,
    errorOnUnmatchedPattern: false,
    overrideConfig: [
      { ignores },
      {
        files: ['**/*.vue'],
        languageOptions: {
          parser: vueParser as Linter.Parser,
          parserOptions: {
            parser: tsParser as Linter.Parser,
            ecmaVersion: 'latest',
            sourceType: 'module',
            extraFileExtensions: ['.vue'],
          },
        },
        plugins: {
          vue: pluginVue,
        },
        rules,
      },
    ],
  });

  const results = await eslint.lintFiles(targets);
  if (!results.length) return 0;

  const formatter = await eslint.loadFormatter('stylish');
  const output = await formatter.format(results);
  if (output.trim()) console.log(output.trimEnd());

  let errorCount = 0;
  let warningCount = 0;
  for (const item of results) {
    errorCount += item.errorCount + item.fatalErrorCount;
    warningCount += item.warningCount;
  }
  const elapsed = Math.round(performance.now() - start);
  console.log(
    `Vue Template ESLint：checked ${results.length} file(s) in ${elapsed}ms (${errorCount} error(s), ${warningCount} warning(s)).`
  );

  if (errorCount > 0) return 1;
  if (loaded.config.denyWarnings && warningCount > 0) return 1;
  return 0;
}
