import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseDocument, stringify } from 'yaml';
import type { LoadedConfig } from '../config/index.ts';

const headerComment = '# Managed by @huan-wu/project-standards (pnpm 12 workspace & supply-chain defaults)\n';

/**
 * 生成或无损合并 pnpm-workspace.yaml，保留仓库原有的 packages 与自定义字段。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 当前生效配置。
 * @returns {{ path: string; content: string } | undefined} 待写入的文件信息，禁用时返回 undefined。
 */
export function preparePnpmWorkspace(root: string, loaded: LoadedConfig): { path: string; content: string } | undefined {
  const workspaceConfig = loaded.config.pnpmWorkspace;
  if (!workspaceConfig) return undefined;

  const path = resolve(root, 'pnpm-workspace.yaml');
  if (existsSync(path)) {
    const raw = readFileSync(path, 'utf8');
    const doc = parseDocument(raw);
    for (const [key, value] of Object.entries(workspaceConfig)) {
      if (value === undefined) continue;
      // 已存在的 packages 或仅允许显式覆盖的列表不轻易破坏，若未设置则写入默认值。
      if (key === 'packages' && doc.has('packages')) continue;
      doc.set(key, value);
    }
    return { path, content: doc.toString() };
  }

  const body = stringify(workspaceConfig, { indent: 2 });
  return { path, content: `${headerComment}${body}` };
}
