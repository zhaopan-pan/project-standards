#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { CLI_NAME } from './cli-name.ts';
import { format, lint, publint, typecheck } from './commands/checks.ts';
import { init } from './commands/init.ts';
import { loadConfig } from './config/index.ts';
import { commitMessage } from './integrations/commitfmt.ts';
import { commitMessageEnv, runHook } from './integrations/lefthook.ts';
import { git } from './integrations/runtime.ts';

const help = `用法：${CLI_NAME} <命令>

  init [--vscode]          初始化命令、pnpm-workspace.yaml 与 Git 钩子，可选配置 VS Code
  check                   检查 lint、格式、TypeScript 与 publint（lib 模式）
  lint [文件...]           检查指定文件或项目（Oxlint + 可配 Vue 模板 ESLint）
  format [--check] [文件...] 格式化指定文件或项目
  typecheck               检查 TypeScript / vue-tsc 项目
  publint                 检查包导出与发布产物规范（publint）
  commit-message <文件>    校验一条 Git 提交信息
`;

/**
 * 从 Git 工作树根目录执行用户命令或钩子命令。
 * @param {string[]} args - 去掉 Node 和脚本路径后的命令行参数。
 * @returns {Promise<number>} 命令的退出码，成功时为 0。
 * @throws {Error} 命令未知，或无法确定工作树、加载配置或启动工具时抛出。
 */
async function main(args: string[]): Promise<number> {
  const [command, ...parameters] = args;
  if (!command || command === 'help' || command === '--help' || command === '-h') {
    console.log(help.trimEnd());
    return 0;
  }

  const cwd = process.cwd();
  const root = realpathSync(resolve(cwd, git(cwd, ['rev-parse', '--show-toplevel']).trim()));
  // 钩子先进入 Lefthook，实际执行的子命令会按需加载配置。
  if (command === '_hook') return runHook(root, parameters);

  const loaded = await loadConfig(root);
  const [option] = parameters;
  const paths = option === '--' ? parameters.slice(1) : parameters;
  switch (command) {
    case 'init':
      if (parameters.length && (option !== '--vscode' || parameters.length !== 1)) {
        throw new Error(`初始化用法：${CLI_NAME} init [--vscode]`);
      }
      init(root, loaded, option === '--vscode');
      return 0;
    case 'check': {
      // 保留每个检查的诊断，退出码取第一个失败结果。
      const results = [
        await lint(root, loaded, []),
        format(root, loaded, [], true),
        typecheck(root, loaded),
        await publint(root, loaded),
      ];
      return results.find(status => status !== 0) ?? 0;
    }
    case 'lint':
      return await lint(root, loaded, paths);
    case 'format':
      return format(root, loaded, option === '--check' ? parameters.slice(1) : paths, option === '--check');
    case 'typecheck':
      return typecheck(root, loaded);
    case 'publint':
      return await publint(root, loaded);
    case '_typecheck-staged':
      return typecheck(root, loaded, true);
    case '_commit-message':
    case 'commit-message':
      return commitMessage(root, loaded, option ?? process.env[commitMessageEnv]);
    default:
      throw new Error(`未知命令：${command}。请运行 ${CLI_NAME} --help。`);
  }
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  process.exitCode = 1;
  console.error(`Project Standards：${error instanceof Error ? error.message : String(error)}`);
}
