import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { LoadedConfig } from '../config/index.ts';
import { runOxc } from '../integrations/oxc.ts';
import { runPublint } from '../integrations/publint.ts';
import { git, packageBin, run } from '../integrations/runtime.ts';
import { runVueTemplateLint } from '../integrations/vue-eslint.ts';

/**
 * 用 Oxlint 检查指定目标，按需串联精简 Vue 模板 ESLint 校验。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 合并后的规则及原始项目覆盖。
 * @param {string[]} paths - 要检查的文件或目录，空数组使用配置中的 lintPaths。
 * @returns {Promise<number>} 首个失败工具的退出码，全部通过时为 0。
 */
export async function lint(root: string, loaded: LoadedConfig, paths: string[]): Promise<number> {
  // 配置文件可能位于包内，显式排除工作树中的依赖目录。
  const flags = ['--no-error-on-unmatched-pattern', '--ignore-pattern', '**/node_modules/**'];
  if (loaded.config.denyWarnings) flags.push('--deny-warnings');
  const targets = paths.length ? paths : loaded.config.lintPaths;
  const oxlintStatus = runOxc('oxlint', root, loaded, [...flags, '--', ...targets]);
  const vueStatus = await runVueTemplateLint(root, loaded, paths);
  return oxlintStatus || vueStatus;
}

/**
 * 用 Oxfmt 检查格式或写入格式化结果。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 合并后的规则及原始项目覆盖。
 * @param {string[]} paths - 文件或目录列表，空数组使用 Oxfmt 的默认扫描范围。
 * @param {boolean} check - 为 true 时只检查，为 false 时写入文件。
 * @returns {number} Oxfmt 的退出码，无匹配目标时为 0。
 */
export function format(root: string, loaded: LoadedConfig, paths: string[], check: boolean): number {
  return runOxc('oxfmt', root, loaded, [check ? '--check' : '--write', '--no-error-on-unmatched-pattern', '--', ...paths]);
}

/**
 * 解析项目用于类型检查的二进制（vue 模式下优先使用 vue-tsc）。
 * @param {string} root - Git 工作树根目录。
 * @param {LoadedConfig} loaded - 当前生效配置。
 * @returns {{ label: string; binary: string }} 类型检查工具名称与二进制路径。
 */
function resolveTypecheckBinary(root: string, loaded: LoadedConfig): { label: string; binary: string } {
  if (loaded.config.mode === 'vue') {
    try {
      return { label: 'vue-tsc', binary: packageBin('vue-tsc', 'vue-tsc', root) };
    } catch {
      // 未安装 vue-tsc 时回退到 typescript/tsc。
    }
  }
  try {
    return { label: 'TypeScript', binary: packageBin('typescript', 'tsc', root) };
  } catch {
    throw new Error('找不到项目的 TypeScript（或 vue-tsc）。请安装 typescript 或配置 typecheck.command。');
  }
}

/**
 * 执行框架自定义命令，或用项目安装的 TypeScript / vue-tsc 检查各 tsconfig。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 包含类型检查目标及执行方式的项目配置。
 * @param {boolean} [staged=false] - 为 true 时，仅在暂存区有 TS/Vue/tsconfig 改动时触发整项目检查。
 * @returns {number} 首个失败命令的退出码，全部通过或跳过时为 0。
 */
export function typecheck(root: string, loaded: LoadedConfig, staged = false): number {
  const options = loaded.config.typecheck;
  if (!options) return 0;
  if (staged) {
    // 使用 NUL 分隔路径，并将重命名拆成删除和新增，保留改名之前的文件类型。
    const names = git(root, ['diff', '--cached', '--no-renames', '--name-only', '-z']);
    if (!names.split('\0').some(path => /\.(?:[cm]?ts|tsx|vue)$|(?:^|\/)tsconfig[^/]*\.json$/i.test(path))) return 0;
  }
  if (options.command) {
    const [command, ...args] = options.command;
    return run(command, args, root);
  }

  const projects = options.projects ?? (existsSync(resolve(root, 'tsconfig.json')) ? ['tsconfig.json'] : []);
  if (!projects.length) {
    if (!staged) console.log('TypeScript：没有配置项目，跳过类型检查。');
    return 0;
  }
  const { label, binary } = resolveTypecheckBinary(root, loaded);

  for (const project of projects) {
    console.log(`${label}：${project}`);
    const status = run(process.execPath, [binary, '--noEmit', '-p', project], root);
    if (status) return status;
  }
  return 0;
}

/**
 * 运行 publint 检查包发布产物与 exports 规范。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 当前生效配置。
 * @returns {Promise<number>} publint 的退出码。
 */
export async function publint(root: string, loaded: LoadedConfig): Promise<number> {
  return await runPublint(root, loaded);
}
