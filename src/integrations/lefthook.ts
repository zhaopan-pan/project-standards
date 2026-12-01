import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { git, packageDirectory, packageRoot, run } from './runtime.ts';

const hookNames = ['pre-commit', 'commit-msg'] as const;
// Git 钩子目录可由多个工作树共享，启用状态放在各自的 Git 目录里。
const marker = 'project-standards-enabled';
const managedMarkers = [
  '# Managed by @huan-wu/project-standards.',
  // 兼容改名前由旧包生成的钩子。
  '# Managed by @huanwu/project-standards.',
];
// 接管改名前由规范包安装的钩子，其他工具管理的脚本仍按冲突处理。
const legacyMarker = 'dev-standards-enabled';
const legacyManaged = '# Managed by @huanwu/dev-standards.';
/** Lefthook 传给提交信息子命令的环境变量名，值为 Git 提供的文件路径。 */
export const commitMessageEnv = 'PROJECT_STANDARDS_COMMIT_MESSAGE';

/**
 * 生成 Git 钩子脚本和当前工作树的启用标记，供初始化一次写入。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @returns {Array<{ path: string, content: string, mode?: number }>} 待写入的路径、内容和可执行权限。
 * @throws {Error} 钩子路径不在当前工作树的 Git 目录，或已有其他工具管理的钩子时抛出。
 */
export function prepareHooks(root: string): Array<{ path: string; content: string; mode?: number }> {
  const gitDir = git(root, ['rev-parse', '--absolute-git-dir']).trim();
  const custom = git(root, ['config', '--get', 'core.hooksPath'], true)?.trim();
  // 允许工作树把钩子安装到自己的 Git 目录，避免迁移时覆盖其他工作树钩子。
  if (custom && resolve(root, custom) !== resolve(gitDir, 'hooks')) {
    throw new Error(`当前 Git 使用自定义 core.hooksPath：${custom}。请先迁移已有 hooks。`);
  }

  const hooksDir = resolve(root, git(root, ['rev-parse', '--git-path', 'hooks']).trim());
  const hooks = hookNames.map(name => {
    const path = resolve(hooksDir, name);
    if (existsSync(path)) {
      const lines = readFileSync(path, 'utf8').split('\n');
      if (!managedMarkers.some(marker => lines.includes(marker)) && !lines.includes(legacyManaged)) {
        throw new Error(`已有 Git 钩子：${path}。请先迁移该脚本。`);
      }
    }

    return {
      path,
      mode: 0o755,
      content: `#!/bin/sh
${managedMarkers[0]}
git_dir=$(git rev-parse --absolute-git-dir) || exit 1
if [ -f "$git_dir/${marker}" ]; then
  cli=node_modules/@huan-wu/project-standards/dist/cli.mjs
elif [ -f "$git_dir/${legacyMarker}" ]; then
  # 其他工作树可能仍在使用改名前的包。
  cli=node_modules/@huanwu/dev-standards/dist/cli.mjs
else
  exit 0
fi
if ! command -v node >/dev/null 2>&1 || [ ! -f "$cli" ]; then
  printf '%s\\n' 'Project Standards：找不到 Node.js 或已安装的规范包，请检查 Git 进程的 PATH 并安装项目依赖。' >&2
  exit 1
fi
exec node "$cli" _hook ${name} "$@"
`,
    };
  });

  return [...hooks, { path: resolve(gitDir, marker), content: 'enabled\n' }];
}

/**
 * 调用当前平台的 Lefthook 二进制执行包内定义的 Git 钩子任务。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {string[]} args - 钩子名及 Git 传入的参数，commit-msg 需要提交信息文件路径。
 * @returns {number} Lefthook 的退出码，Git 用它判断是否允许提交。
 * @throws {Error} 钩子参数无效或当前平台的二进制缺失时抛出。
 */
export function runHook(root: string, args: string[]): number {
  const [name, message] = args;
  if (name !== 'pre-commit' && name !== 'commit-msg') throw new Error('未知的 Git 钩子。');
  if (name === 'commit-msg' && !message) throw new Error('Git 未传入提交信息文件。');

  // Node 和 Lefthook 对 Windows 平台使用不同名称，包名按 Lefthook 的约定解析。
  const system = process.platform === 'win32' ? 'windows' : process.platform;
  const platform = `lefthook-${system}-${process.arch}`;
  const executable = system === 'windows' ? 'lefthook.exe' : 'lefthook';
  let binary: string;
  try {
    binary = resolve(packageDirectory(platform), 'bin', executable);
  } catch {
    throw new Error(`找不到 ${platform}，请检查当前平台和 pnpm 的可选依赖安装设置。`);
  }

  return run(binary, ['run', ...args], root, {
    env: {
      ...process.env,
      LEFTHOOK_CONFIG: resolve(packageRoot, 'config', 'lefthook.yml'),
      LEFTHOOK_NO_AUTO_INSTALL: '1',
      [commitMessageEnv]: message ? resolve(root, message) : undefined,
    },
  });
}
