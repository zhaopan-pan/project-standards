import type { OxfmtConfig } from 'oxfmt';

/** 默认跳过格式化的构建产物、自动生成类型声明与非代码静态文件。 */
export const defaultOxfmtIgnorePatterns: string[] = [
  '**/dist/**',
  '**/auto-imports.d.ts',
  '**/components.d.ts',
  '**/typed-router.d.ts',
  '**/*.svg',
  '**/*.sh',
];

/** 内置 Oxfmt 默认格式化选项（对齐 eslint-config-with-prettier 的 Prettier 规范）。 */
export const defaultOxfmtConfig: OxfmtConfig = {
  // 优先把代码排在 130 列以内。
  printWidth: 130,
  // 使用两个空格缩进。
  tabWidth: 2,
  useTabs: false,
  // 保留语句末尾的分号。
  semi: true,
  // 字符串和 JSX 属性优先使用单引号。
  singleQuote: true,
  jsxSingleQuote: true,
  // 对象属性名仅在语法要求时加引号。
  quoteProps: 'as-needed',
  // 对象字面量的大括号内保留空格。
  bracketSpacing: true,
  // 多行标签的结束尖括号 `>` 单独换行，不与最后一行属性同行。
  bracketSameLine: false,
  // 对象和数组使用 ES5 风格的尾随逗号。
  trailingComma: 'es5',
  // 单参数箭头函数省略括号。
  arrowParens: 'avoid',
  // 保留 Markdown 正文原有的换行方式。
  proseWrap: 'preserve',
  // HTML 空白按 CSS 显示规则处理。
  htmlWhitespaceSensitivity: 'css',
  // Vue SFC 的 <script> 和 <style> 顶层代码不额外缩进。
  vueIndentScriptAndStyle: false,
  // Oxfmt 不支持 Prettier 的 auto，统一使用 LF 换行符。
  endOfLine: 'lf',
  // 不重新排列 package.json 的字段。
  sortPackageJson: false,
  // 跳过构建产物、自动生成声明及无需格式化的静态文件。
  ignorePatterns: [...defaultOxfmtIgnorePatterns],
};
