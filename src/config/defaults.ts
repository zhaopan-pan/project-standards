import type { ResolvedConfig } from './types.ts';

/** 供 CLI 与 Oxc 配置入口共享的内置规则。 */
export const defaultConfig: ResolvedConfig = {
  oxlint: {
    // 确定性的代码问题按错误报告。
    categories: { correctness: 'error' },
    rules: {
      // 没有重新赋值的变量使用 const。
      'eslint/prefer-const': 'error',
      // 未使用的导入、参数和变量都报错。
      'eslint/no-unused-vars': [
        'error',
        {
          // 检查所有位置的参数，允许用下划线明确标记未使用项。
          args: 'all',
          argsIgnorePattern: '^_',
          // 检查 catch 参数，允许用下划线明确标记未使用项。
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          // 数组解构和普通变量使用同样的下划线约定。
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          // 对象剩余属性解构常用来排除同级属性。
          ignoreRestSiblings: true,
        },
      ],
      // 禁止重复声明和无意留下的空实现。
      'eslint/no-redeclare': 'error',
      'eslint/no-empty-function': 'error',
      // 显式 any 会出现在诊断里。
      'typescript/no-explicit-any': 'warn',
    },
  },
  oxfmt: {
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
  },
  commitfmt: {
    lint: {
      header: {
        // 项目可以替换这一整组允许的提交类型。
        'type-enum': [
          'feat',
          'task',
          'fix',
          'docs',
          'style',
          'refactor',
          'perf',
          'test',
          'build',
          'ci',
          'chore',
          'revert',
          'wip',
          'workflow',
          'types',
          'other',
          'release',
        ],
        // 标题必须包含类型和至少一个字符的描述。
        'type-required': true,
        'description-min-length': 1,
        // 标题长度上限为 150，描述末尾不要求句号。
        'max-length': 150,
        'description-full-stop': false,
      },
      footer: {
        // 允许只用 BREAKING CHANGE 页脚声明破坏性变更。
        'breaking-exclamation': false,
      },
    },
  },
  // 从项目根 tsconfig.json 推断类型检查范围。
  typecheck: {},
  // 提交时将 lint 警告视为失败，保持博客的现有策略。
  denyWarnings: true,
  // 默认检查仓库，项目可缩小 lint 范围。
  lintPaths: ['.'],
};
