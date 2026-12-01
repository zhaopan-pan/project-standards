import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { stringify } from 'smol-toml';
import type { LoadedConfig } from '../config/index.ts';
import { git, packageBin, run } from './runtime.ts';

/**
 * 用生效的 Commitfmt 规则校验一条 Git 提交信息。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 包含 Commitfmt 生效规则的项目配置。
 * @param {string | undefined} file - Git 提供的消息文件路径，可为绝对路径或相对工作树的路径。
 * @returns {number} Commitfmt 的退出码，提交信息合规时为 0。
 * @throws {Error} 缺少提交信息文件或无法初始化临时 Git 仓库时抛出。
 */
export function commitMessage(root: string, loaded: LoadedConfig, file: string | undefined): number {
  if (!file) throw new Error('请提供提交信息文件。');
  const input = readFileSync(resolve(root, file), 'utf8');
  const config = { ...loaded.config.commitfmt };

  // 优先使用规范中的显式配置，缺省时沿用调用仓库的注释和提交尾注设置。
  const comment =
    git(root, ['config', '--get', 'core.commentString'], true) ?? git(root, ['config', '--get', 'core.commentChar'], true);
  const separators = git(root, ['config', '--get', 'trailer.separators'], true);
  if (comment !== undefined) config['comment-symbol'] ??= comment.replace(/\n$/, '');
  if (separators !== undefined) config['footer-separators'] ??= separators.replace(/\n$/, '');

  // Git 钩子继承仓库本地变量。清除它们，避免临时命令读写调用仓库。
  const env = { ...process.env };
  const localKeys = git(root, ['rev-parse', '--local-env-vars']).trim().split('\n');
  for (const key of localKeys) delete env[key];
  env.GIT_CONFIG_NOSYSTEM = '1';
  env.GIT_CONFIG_GLOBAL = devNull;

  // Commitfmt 通过真实的 .git 目录定位配置。临时仓库同时支持普通和链接工作树。
  const temporary = mkdtempSync(resolve(tmpdir(), 'project-standards-commitfmt-'));
  try {
    const status = run('git', ['init', '--quiet', '--template='], temporary, { env });
    if (status !== 0) throw new Error('无法初始化 Commitfmt 临时 Git 仓库。');
    writeFileSync(resolve(temporary, '.commitfmt.toml'), stringify(config));
    return run(process.execPath, [packageBin('commitfmt', 'commitfmt'), '--lint', '--no-color'], temporary, { env, input });
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}
