import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { LoadedConfig } from '../config/index.ts';
import { runOxc } from '../integrations/oxc.ts';
import { git, packageBin, run } from '../integrations/runtime.ts';

/**
 * 用 Oxlint 检查指定目标，按项目配置决定警告是否导致失败。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 合并后的规则及原始项目覆盖。
 * @param {string[]} paths - 要检查的文件或目录，空数组使用配置中的 lintPaths。
 * @returns {number} Oxlint 的退出码，无匹配目标时为 0。
 */
export function lint(root: string, loaded: LoadedConfig, paths: string[]): number {
  // 配置文件可能位于包内，显式排除工作树中的依赖目录。
  const flags = ['--no-error-on-unmatched-pattern', '--ignore-pattern', '**/node_modules/**'];
  if (loaded.config.denyWarnings) flags.push('--deny-warnings');
  const targets = paths.length ? paths : loaded.config.lintPaths;
  return runOxc('oxlint', root, loaded, [...flags, '--', ...targets]);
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
 * 执行框架自定义命令，或用项目安装的 TypeScript 检查各 tsconfig。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 包含类型检查目标及执行方式的项目配置。
 * @param {boolean} [staged=false] - 为 true 时，仅在暂存区有 TypeScript 或 tsconfig 改动时触发整项目检查。
 * @returns {number} 首个失败命令的退出码，全部通过或跳过时为 0。
 */
export function typecheck(root: string, loaded: LoadedConfig, staged = false): number {
  const options = loaded.config.typecheck;
  if (!options) return 0;
  if (staged) {
    // 使用 NUL 分隔路径，并将重命名拆成删除和新增，保留改名之前的文件类型。
    const names = git(root, ['diff', '--cached', '--no-renames', '--name-only', '-z']);
    if (!names.split('\0').some(path => /\.(?:[cm]?ts|tsx)$|(?:^|\/)tsconfig[^/]*\.json$/i.test(path))) return 0;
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
  let binary: string;
  try {
    binary = packageBin('typescript', 'tsc', root);
  } catch {
    throw new Error('找不到项目的 TypeScript。请安装 typescript 或配置 typecheck.command。');
  }

  for (const project of projects) {
    console.log(`TypeScript：${project}`);
    const status = run(process.execPath, [binary, '--noEmit', '-p', project], root);
    if (status) return status;
  }
  return 0;
}
