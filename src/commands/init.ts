import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { applyEdits, modify, parse, printParseErrorCode } from 'jsonc-parser';
import type { ParseError } from 'jsonc-parser';
import { CLI_NAME } from '../cli-name.ts';
import type { LoadedConfig } from '../config/index.ts';
import { prepareHooks } from '../integrations/lefthook.ts';
import { editorConfigPath, removeManagedEditorIgnores, removeOldOxcConfigs } from '../integrations/oxc.ts';
import { preparePnpmWorkspace } from '../integrations/pnpm-workspace.ts';

const formatter = 'oxc.oxc-vscode';
const prettier = 'esbenp.prettier-vscode';
// Oxfmt 默认支持的 VS Code 语言 ID。Astro 和 Svelte 在下方按实际编辑器配置启用。
const supportedLanguages = [
  'css',
  'graphql',
  'html',
  'javascript',
  'javascriptreact',
  'json',
  'jsonc',
  'less',
  'markdown',
  'mdx',
  'scss',
  'toml',
  'typescript',
  'typescriptreact',
  'vue',
  'yaml',
];

const jsoncAssociations: Record<string, string> = {
  'tsconfig/*.json': 'jsonc',
  'tsconfig*.json': 'jsonc',
  '**/tsconfig.*.json': 'jsonc',
  '.oxlintrc.json': 'jsonc',
  '.oxfmtrc.json': 'jsonc',
};

/**
 * 局部修改 JSONC 属性，保留已有注释和换行风格。
 * @param {string} text - 现有文件内容。
 * @param {string[]} path - 从根对象到目标属性的键序列。
 * @param {string | boolean} value - 写入目标属性的值。
 * @returns {string} 更新后的完整文件内容。
 */
function updateJson(text: string, path: string[], value: string | boolean): string {
  return applyEdits(
    text,
    modify(text, path, value, {
      formattingOptions: {
        insertSpaces: true,
        tabSize: 2,
        eol: text.includes('\r\n') ? '\r\n' : '\n',
      },
    })
  );
}

/**
 * 解析 JSONC，并要求顶层值为对象。
 * @template T - 调用方期望的对象形状，仅检查顶层对象类型。
 * @param {string} text - 待解析的文件内容。
 * @param {string} path - 用于报告解析问题的文件路径。
 * @returns {T} 解析后的对象。
 * @throws {Error} JSONC 无效，或顶层值不是对象时抛出。
 */
function readObject<T>(text: string, path: string): T {
  const errors: ParseError[] = [];
  const data: unknown = parse(text, errors, { allowTrailingComma: true });
  const error = errors[0];
  if (error || typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error(`${path} 需要包含有效的 JSON 对象${error ? `（${printParseErrorCode(error.error)}）` : ''}。`);
  }
  return data as T;
}

/**
 * 注册或升级规范包的 check 和 lint，并提示自定义脚本的接入方式。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @returns {{ path: string, content: string }} package.json 的输出路径和更新后的内容。
 */
function updateScripts(root: string): { path: string; content: string } {
  const path = resolve(root, 'package.json');
  let content = readFileSync(path, 'utf8');
  const manifest = readObject<{ scripts?: Record<string, string> }>(content, path);
  for (const name of ['check', 'lint']) {
    const command = `${CLI_NAME} ${name}`;
    const previous = manifest.scripts?.[name];
    if (previous === undefined || previous === `dev-standards ${name}` || previous === `project-standards ${name}`) {
      content = updateJson(content, ['scripts', name], command);
    } else if (previous !== command) {
      console.log(`保留已有 scripts.${name}。如需接入，请将其迁移为 "${command}"。`);
    }
  }
  return { path, content };
}

/**
 * 准备 VS Code 的 Oxc 配置和默认格式化器设置，保留用户的保存行为。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 用于确定编辑器配置入口和框架支持的项目配置。
 * @returns {{ path: string, content: string }} settings.json 的输出路径和更新后的 JSONC 内容。
 */
function updateEditor(root: string, loaded: LoadedConfig): { path: string; content: string } {
  const path = resolve(root, '.vscode', 'settings.json');
  let content = existsSync(path) ? readFileSync(path, 'utf8') : '{}\n';
  if (content.trim() === '') content = '{}\n';
  const settings = readObject<Record<string, unknown>>(content, path);
  const { astro, svelte } = loaded.config.oxfmt;
  const languages = new Set(supportedLanguages);
  if (astro) languages.add('astro');
  if (svelte) languages.add('svelte');

  const configured = new Set<string>();
  const migrations: string[] = [];
  for (const [selector, other] of Object.entries(settings)) {
    if (!/^\[[^\]]+\](?:\[[^\]]+\])*$/.test(selector) || !other || typeof other !== 'object') continue;
    const current = (other as Record<string, unknown>)['editor.defaultFormatter'];
    if (typeof current !== 'string') continue;

    const ids = selector.slice(1, -1).split('][');
    const allSupported = ids.every(id => languages.has(id));
    // 混合语言的 Prettier 分组保持原样，在下一轮为其中受支持的语言补单独设置。
    if (current !== prettier || allSupported) for (const id of ids) configured.add(id);
    if (current === prettier && allSupported) {
      content = updateJson(content, [selector, 'editor.defaultFormatter'], formatter);
      migrations.push(selector);
    }
  }

  for (const language of languages) {
    if (configured.has(language)) continue;
    const selector = `[${language}]`;
    content = updateJson(content, [selector, 'editor.defaultFormatter'], formatter);
    if (settings['editor.defaultFormatter'] === prettier) migrations.push(selector);
  }

  content = updateJson(content, ['oxc.configPath'], editorConfigPath('oxlint'));
  content = updateJson(content, ['oxc.fmt.configPath'], editorConfigPath('oxfmt'));
  content = updateJson(content, ['oxc.enable.oxfmt'], true);
  const existingAssociations =
    settings['files.associations'] && typeof settings['files.associations'] === 'object'
      ? (settings['files.associations'] as Record<string, unknown>)
      : {};
  for (const [pattern, language] of Object.entries(jsoncAssociations)) {
    if (existingAssociations[pattern] === undefined) {
      content = updateJson(content, ['files.associations', pattern], language);
    }
  }
  if (migrations.length) console.log(`VS Code 默认格式化工具已从 Prettier 切换到 Oxfmt：${migrations.join(' ')}`);
  return { path, content };
}

/**
 * 为项目配置命令与 Git 钩子，可按需接入 VS Code。
 * @param {string} root - Git 工作树根目录的绝对路径。
 * @param {LoadedConfig} loaded - 项目的生效配置和覆盖项。
 * @param {boolean} configureEditor - 是否同时更新工作区的 VS Code 设置。
 * @returns {void} 初始化通过写入文件和日志体现。
 */
export function init(root: string, loaded: LoadedConfig, configureEditor: boolean): void {
  // 先准备全部文件，遇到配置或钩子冲突时可以在写入前报错。
  const files: { path: string; content: string; mode?: number }[] = [updateScripts(root), ...prepareHooks(root)];
  const pnpmWorkspace = preparePnpmWorkspace(root, loaded);
  if (pnpmWorkspace) files.push(pnpmWorkspace);
  if (configureEditor) files.push(updateEditor(root, loaded));
  for (const file of files) {
    mkdirSync(dirname(file.path), { recursive: true });
    if (!existsSync(file.path) || readFileSync(file.path, 'utf8') !== file.content) {
      writeFileSync(file.path, file.content, { mode: file.mode });
    }
  }
  removeManagedEditorIgnores(root);
  removeOldOxcConfigs(root);
  if (configureEditor && (loaded.config.oxlint.ignorePatterns?.length || loaded.config.oxfmt.ignorePatterns?.length)) {
    console.log('VS Code 的「格式化文档」遵循编辑器的配置。要应用项目的 ignorePatterns，请运行 pnpm exec pstd format。');
  }
  console.log('Project Standards 初始化完成。可以运行 pnpm check 或 pnpm lint。');
}
