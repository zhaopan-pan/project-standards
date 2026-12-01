import { randomUUID } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { LoadedConfig } from '../config/index.ts';
import { packageBin, packageRoot, run } from './runtime.ts';

type OxcTool = 'oxlint' | 'oxfmt';

const oxcTools = ['oxlint', 'oxfmt'] as const;
const ignoreNames = { oxlint: '.eslintignore', oxfmt: '.prettierignore' };
const managedIgnore = /^# BEGIN Project Standards\r?\n[\s\S]*?^# END Project Standards(?:\r?\n|$)/m;
// 只匹配 Oxc 的常用配置名，并且跳过规范包自己安装的配置文件。
const configName = /^(?:\.ox(?:lint|fmt)rc\.jsonc?|ox(?:lint|fmt)\.config\.(?:jsonc?|[cm]?[jt]s))$/;
const temporaryConfigs = '/.pstd-oxc-*.mjs';

/**
 * 得到 VS Code 工作区相对的包内配置路径。
 * @param {OxcTool} tool - 读取配置的 Oxc 工具。
 * @returns {string} 写入工作区设置的可移植路径。
 */
export function editorConfigPath(tool: OxcTool): string {
  return `node_modules/@huan-wu/project-standards/config/${tool}.mjs`;
}

/**
 * 读取 Oxc 的原生忽略文件，并分离由规范包维护的区块。
 * @param {string} root - Git 工作树根目录。
 * @param {OxcTool} tool - 读取忽略文件的 Oxc 工具。
 * @returns {{ path: string, content: string, userContent: string }} 文件路径、内容和用户维护的内容。
 */
function readIgnores(root: string, tool: OxcTool): { path: string; content: string; userContent: string } {
  const path = resolve(root, ignoreNames[tool]);
  const content = existsSync(path) ? readFileSync(path, 'utf8') : '';
  return { path, content, userContent: content.replace(managedIgnore, '') };
}

/**
 * 清理旧版本为编辑器生成的忽略区块，保留手写的内容。
 * @param {string} root - Git 工作树根目录。
 * @returns {void} 通过更新或删除文件及日志体现清理结果。
 */
export function removeManagedEditorIgnores(root: string): void {
  for (const tool of oxcTools) {
    const { path, content, userContent } = readIgnores(root, tool);
    if (content === userContent || !lstatSync(path, { throwIfNoEntry: false })?.isFile()) continue;
    if (userContent) {
      writeFileSync(path, userContent);
    } else {
      unlinkSync(path);
    }
    console.log(`已清理 pstd 生成的忽略规则：${relative(root, path)}`);
  }
}

/**
 * 移除 Oxc 默认会查找的旧项目配置。
 * @param {string} root - Git 工作树根目录。
 * @returns {void} 通过删除文件和终端日志体现清理结果。
 */
export function removeOldOxcConfigs(root: string): void {
  const directories = [root];
  for (const directory of directories) {
    const entries = readdirSync(directory, { withFileTypes: true });
    // 子模块及嵌套仓库各自维护配置，符号链接目录也不进入。
    if (directory !== root && entries.some(entry => entry.name === '.git')) continue;

    for (const entry of entries) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '.git' && entry.name !== 'node_modules') directories.push(path);
        continue;
      }
      if (!configName.test(entry.name) || (!entry.isFile() && !entry.isSymbolicLink())) continue;
      unlinkSync(path);
      console.log(`已删除旧 Oxc 配置：${relative(root, path)}`);
    }
  }
}

/**
 * 用当前项目规则执行 Oxc，并让原生路径规则继续按工作树解析。
 * @param {OxcTool} tool - 要运行的 Oxlint 或 Oxfmt。
 * @param {string} root - Git 工作树根目录。
 * @param {LoadedConfig} loaded - 当前命令读取的生效规则。
 * @param {string[]} args - 除配置文件参数外传给 Oxc 的参数。
 * @returns {number} Oxc 子进程的退出码。
 */
export function runOxc(tool: OxcTool, root: string, loaded: LoadedConfig, args: string[]): number {
  const binary = packageBin(tool, tool);
  const config = loaded.config[tool];
  const { content, userContent } = readIgnores(root, tool);
  const nativeArgs: string[] = [];
  const temporaryFiles: string[] = [];
  const basename = resolve(root, `.pstd-oxc-${randomUUID()}`);
  try {
    // 跳过旧版本写入的规则副本，即使项目尚未重新初始化也使用当前规则。
    if (content !== userContent) {
      const ignore = `${basename}.ignore`;
      writeFileSync(ignore, userContent, { flag: 'wx' });
      temporaryFiles.push(ignore);
      nativeArgs.push('--ignore-path', ignore);
    }

    let path = resolve(packageRoot, 'config', `${tool}.mjs`);
    if (config.ignorePatterns?.length) {
      // Oxc 以配置文件所在目录匹配 ignorePatterns。临时入口保留此原生语义，避免修改工作区配置。
      path = `${basename}.mjs`;
      const snapshot = { ...config, ignorePatterns: [...config.ignorePatterns, temporaryConfigs] };
      writeFileSync(path, `export default ${JSON.stringify(snapshot)};\n`, { flag: 'wx' });
      temporaryFiles.push(path);
    }
    // 并发检查时，也要跳过另一条命令生成的临时入口。
    const input = tool === 'oxfmt' ? [...args, `!${temporaryConfigs}`] : args;
    if (tool === 'oxlint') nativeArgs.push('--ignore-pattern', temporaryConfigs);
    return run(process.execPath, [binary, '-c', path, '--disable-nested-config', ...nativeArgs, ...input], root);
  } finally {
    for (const path of temporaryFiles) rmSync(path, { force: true });
  }
}
