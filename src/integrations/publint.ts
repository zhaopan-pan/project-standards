import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { LoadedConfig } from '../config/index.ts';

/**
 * 使用 publint 检查包导出字段、类型声明与打包产物是否符合发布规范。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 当前生效配置。
 * @returns {Promise<number>} publint 的退出码，禁用、跳过私有包或无错误时为 0。
 */
export async function runPublint(root: string, loaded: LoadedConfig): Promise<number> {
  const options = loaded.config.publint;
  if (!options.enabled) return 0;

  const manifestPath = resolve(root, 'package.json');
  if (!existsSync(manifestPath)) return 0;

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { private?: boolean };
  if (manifest.private && !options.checkPrivate) {
    console.log('Publint：私有包，跳过发布产物检查。');
    return 0;
  }

  const start = performance.now();
  const [{ publint }, { formatMessage }] = await Promise.all([import('publint'), import('publint/utils')]);
  const { messages, pkg } = await publint({
    pkgDir: root,
    level: options.level,
    strict: options.strict,
  });

  let errorCount = 0;
  let warningCount = 0;
  for (const message of messages) {
    if (message.type === 'error') errorCount += 1;
    if (message.type === 'warning') warningCount += 1;
    const text = formatMessage(message, pkg);
    if (text) console.log(`[publint ${message.type}] ${text}`);
  }
  const elapsed = Math.round(performance.now() - start);
  console.log(`Publint：${errorCount} error(s), ${warningCount} warning(s) (${elapsed}ms).`);

  return errorCount > 0 ? 1 : 0;
}
