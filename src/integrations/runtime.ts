import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** 发布后本模块打包到 dist，包内的配置资源从其上一级目录读取。 */
export const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);

/**
 * 按 Node 的模块查找规则定位已安装依赖。
 * @param {string} name - npm 包名，可以包含作用域。
 * @param {string} [from] - 包解析起点目录。省略时从规范包解析，指定项目时从项目解析。
 * @returns {string} 依赖的 package.json 所在目录。
 * @throws {Error} 依赖或它的 package.json 无法解析时抛出。
 */
export function packageDirectory(name: string, from?: string): string {
  const resolvePackage = from ? createRequire(resolve(from, 'package.json')).resolve : require.resolve;
  return dirname(resolvePackage(`${name}/package.json`));
}

/**
 * 读取依赖的 bin 字段，兼容字符串与命令映射两种声明方式。
 * @param {string} name - 提供命令的 npm 包名。
 * @param {string} executable - bin 映射中的命令名。
 * @param {string} [from] - 包解析起点目录，省略时从规范包解析。
 * @returns {string} 命令脚本的绝对路径。
 * @throws {Error} 无法解析依赖，或依赖未声明对应命令时抛出。
 */
export function packageBin(name: string, executable: string, from?: string): string {
  const directory = packageDirectory(name, from);
  const manifest: { bin?: string | Record<string, string> } = JSON.parse(
    readFileSync(resolve(directory, 'package.json'), 'utf8')
  );
  const entry = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[executable];
  if (!entry) throw new Error(`${name} 没有提供 ${executable} 命令。`);
  return resolve(directory, entry);
}

interface CommandOptions {
  /** 提供给子进程的完整环境，省略时继承当前进程。 */
  env?: NodeJS.ProcessEnv;
  /** 通过 stdin 传入的文本，省略时继承当前进程的 stdin。 */
  input?: string;
}

/**
 * 同步运行工具，把诊断直接输出给当前终端或 Git 客户端。
 * @param {string} command - 可执行文件名或路径。
 * @param {string[]} args - 逐项传给子进程的参数，由 Node 直接传递。
 * @param {string} cwd - 子进程的工作目录。
 * @param {CommandOptions} [options] - 自定义环境和标准输入。
 * @returns {number} 退出码，被信号中断时返回 1。
 * @throws {Error} 子进程无法启动时抛出。
 */
export function run(command: string, args: string[], cwd: string, options: CommandOptions = {}): number {
  const result = spawnSync(command, args, {
    cwd,
    env: options.env,
    input: options.input,
    stdio: [options.input === undefined ? 'inherit' : 'pipe', 'inherit', 'inherit'],
  });
  if (result.error) throw new Error(`无法运行 ${command}：${result.error.message}`);
  return result.status ?? 1;
}

/**
 * 在指定目录执行必须成功的 Git 查询。
 * @param {string} root - 执行 Git 的工作目录。
 * @param {string[]} args - Git 子命令及参数。
 * @returns {string} Git 原始标准输出，包括尾随换行。
 * @throws {Error} Git 命令失败时抛出。
 */
export function git(root: string, args: string[]): string;
/**
 * 查询允许缺失的 Git 值，例如仓库未配置的选项。
 * @param {string} root - 执行 Git 的工作目录。
 * @param {string[]} args - 退出码 1 表示缺失的 Git 子命令及参数。
 * @param {true} allowMissing - 为 true 时将退出码 1 视为正常缺失。
 * @returns {string | undefined} Git 原始标准输出，缺失时为 undefined。
 * @throws {Error} Git 命令以其他非零状态退出时抛出。
 */
export function git(root: string, args: string[], allowMissing: true): string | undefined;
/**
 * 捕获 Git 查询的输出，并区分可接受的缺失和执行错误。
 * @param {string} root - 执行 Git 的工作目录。
 * @param {string[]} args - Git 子命令及参数。
 * @param {boolean} [allowMissing=false] - 是否允许退出码 1。
 * @returns {string | undefined} Git 原始标准输出，允许缺失且退出码为 1 时为 undefined。
 */
export function git(root: string, args: string[], allowMissing = false): string | undefined {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (result.status === 0) return result.stdout;
  if (allowMissing && result.status === 1) return undefined;
  throw new Error(result.error?.message ?? (result.stderr.trim() || `git ${args.join(' ')} 执行失败。`));
}
