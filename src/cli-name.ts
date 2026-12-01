import manifest from '../package.json' with { type: 'json' };

const [name] = Object.keys(manifest.bin);
if (!name) throw new Error('package.json 的 bin 缺少 CLI 命令声明。');

/** CLI 命令名取自 npm 包的单一 bin 入口。 */
export const CLI_NAME = name;
