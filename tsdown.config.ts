import { defineConfig } from 'tsdown';

export default defineConfig({
  // CLI、项目配置 API 和 Oxc 加载逻辑共用同一份配置实现。
  entry: { cli: 'src/cli.ts', config: 'src/config/index.ts', oxc: 'src/config/oxc.ts' },
  // 为包提供 ESM 与生成的类型声明。
  format: 'esm',
  fixedExtension: true,
  dts: true,
  // 编译结果支持包声明的最低 Node 版本。
  target: 'node22.18',
});
