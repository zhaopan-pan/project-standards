import type { OxfmtConfig } from 'oxfmt';

/** 内置 Oxfmt 默认格式化选项。 */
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
  // 对象和数组使用 ES5 风格的尾随逗号。
  trailingComma: 'es5',
  // 单参数箭头函数省略括号。
  arrowParens: 'avoid',
  // 保留 Markdown 正文原有的换行方式。
  proseWrap: 'preserve',
  // HTML 空白按 CSS 显示规则处理。
  htmlWhitespaceSensitivity: 'css',
  // 不重新排列 package.json 的字段。
  sortPackageJson: false,
};
