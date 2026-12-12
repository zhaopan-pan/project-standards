import type { OxlintConfig } from 'oxlint';
import type { ProjectMode, StrictConfig } from '../types.ts';

/** 默认全局声明（Node 运行时与公司内部前端项目常用全局变量）。 */
export const defaultOxlintGlobals: NonNullable<OxlintConfig['globals']> = {
  console: 'readonly',
  process: 'readonly',
  Buffer: 'readonly',
  __dirname: 'readonly',
  __filename: 'readonly',
  global: 'readonly',
  module: 'readonly',
  require: 'readonly',
  NodeJS: 'readonly',
  sleep: 'readonly',
  isClient: 'readonly',
  getLanguage: 'readonly',
  UG: 'readonly',
  definePreloadModule: 'readonly',
};

/** 默认忽略的构建产物、静态资源与自动生成声明文件。 */
export const defaultOxlintIgnorePatterns: string[] = [
  '**/dist/**',
  'dev-tools/**',
  'public/**',
  '**/assets/**',
  '**/auto-imports.d.ts',
  '**/components.d.ts',
  '**/typed-router.d.ts',
];

/** 所有模式共用的基础 Oxlint 规则（对齐 eslint-config-with-prettier 的核心 ESLint 与 TS 规则）。 */
export const baseOxlintRules: NonNullable<OxlintConfig['rules']> = {
  // 生产环境提示 console，开发环境不限制。
  'eslint/no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
  // 禁用 debugger（警告级别）。
  'eslint/no-debugger': 'warn',
  // 没有重新赋值的变量使用 const。
  'eslint/prefer-const': 'error',
  // 禁止在 switch 的 case 子句中重复测试表达式。
  'eslint/no-duplicate-case': 'error',
  // 禁止无意留下的空函数。
  'eslint/no-empty-function': 'error',
  // 允许转义字符，覆盖 correctness 默认 error，保持与历史规范一致。
  'eslint/no-useless-escape': 'off',
  // 禁止空块语句，但允许空 catch。
  'eslint/no-empty': ['error', { allowEmptyCatch: true }],
  // 强制 for 循环更新子句朝正确方向移动。
  'eslint/for-direction': 'error',
  // 允许直接在对象上调用 Object.prototype 方法。
  'eslint/no-prototype-builtins': 'off',
  // 允许异步函数作为 Promise 执行器，覆盖 correctness 默认 error。
  'eslint/no-async-promise-executor': 'off',
  // 禁止重复声明（Oxlint 原生兼容 TypeScript 函数重载）。
  'eslint/no-redeclare': 'error',
  // 允许必要的布尔类型转换，覆盖 correctness 默认 error。
  'eslint/no-extra-boolean-cast': 'off',
  // 允许短路/三元表达式语句，覆盖 correctness 默认 error。
  'eslint/no-unused-expressions': 'off',
  // 强制使用 === 和 !==。
  'eslint/eqeqeq': ['error', 'always'],
  // 未使用的导入、参数和变量都报错，允许 _ 前缀忽略。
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
  // 强制类型导入与常量断言，减少无效运行时依赖。
  'typescript/consistent-type-imports': 'error',
  'typescript/no-import-type-side-effects': 'error',
  'typescript/prefer-as-const': 'error',
  // 允许非连续的函数重载签名。
  'typescript/adjacent-overload-signatures': 'off',
  // 兼容历史代码与构建脚本中的 require 调用。
  'typescript/no-require-imports': 'off',
  'typescript/no-var-requires': 'off',
};

/** 纯 TS 库（lib）模式下的严格 Oxlint TypeScript 规则。 */
export const libOxlintRules: NonNullable<OxlintConfig['rules']> = {
  ...baseOxlintRules,
  // 禁止在库代码中出现隐式或显式 any，确保导出类型清晰。
  'typescript/no-explicit-any': 'error',
  // 导出函数与类方法必须显式标注参数和返回类型，保障 .d.ts 稳定性。
  'typescript/explicit-module-boundary-types': 'error',
  // 禁止非空断言与不安全的类型注解逃生舱。
  'typescript/no-non-null-assertion': 'error',
  'typescript/ban-ts-comment': 'error',
  // 禁止使用不精确或易误导的内置类型。
  'typescript/no-empty-object-type': 'error',
  'typescript/no-unsafe-function-type': 'error',
  'typescript/no-wrapper-object-types': 'error',
};

/** Vue 3 应用（vue）模式下的 Oxlint 规则（含 Oxlint 原生 Vue 推荐规则，与 Vue 模板 ESLint 零重叠）。 */
export const vueOxlintRules: NonNullable<OxlintConfig['rules']> = {
  ...baseOxlintRules,
  // 业务应用中显式 any 默认保留警告级别，开启 strict.enable 后升级为 error。
  'typescript/no-explicit-any': 'warn',
  // Vue 业务模式下放宽部分 TS 限制，与 eslint-config-with-prettier 保持一致。
  'typescript/no-unsafe-function-type': 'off',
  'typescript/ban-ts-comment': 'off',
  // Oxlint 原生实现的 Vue 推荐规则（correctness 类别已由 categories 默认开启）。
  'vue/no-multiple-slot-args': 'warn',
  'vue/no-required-prop-with-default': 'warn',
  'vue/component-definition-name-casing': 'warn',
  'vue/prop-name-casing': 'warn',
  'vue/require-default-prop': 'warn',
  'vue/require-prop-types': 'warn',
};

/** 开启 strict.enable 时的 TypeScript 严格规则。 */
export const strictTsOxlintRules: NonNullable<OxlintConfig['rules']> = {
  // 严格模式下显式使用 any 报错。
  'typescript/no-explicit-any': 'error',
};

/** 开启 strict.vue 时由 Oxlint 原生执行的 Vue 严格规则。 */
export const strictVueOxlintRules: NonNullable<OxlintConfig['rules']> = {
  // 限制单组件最大 props 数量，降低组件接口复杂度。
  'vue/max-props': ['error', { maxProps: 12 }],
};

/**
 * 按项目模式与严格模式生成默认的 Oxlint 配置。
 * @param {ProjectMode} mode - 项目模式（lib 或 vue）。
 * @param {StrictConfig} [strict] - 严格模式配置。
 * @returns {OxlintConfig} 对应模式的 Oxlint 默认配置。
 */
export function createOxlintDefaultConfig(mode: ProjectMode, strict: StrictConfig = { enable: false, vue: false }): OxlintConfig {
  const isLib = mode === 'lib';
  const strictVue = Boolean(strict.vue);
  return {
    plugins: isLib ? ['eslint', 'typescript', 'unicorn', 'oxc'] : ['eslint', 'typescript', 'unicorn', 'oxc', 'vue'],
    // 确定性的代码问题按错误报告。
    categories: { correctness: 'error' },
    globals: { ...defaultOxlintGlobals },
    ignorePatterns: [...defaultOxlintIgnorePatterns],
    rules: {
      ...(isLib ? libOxlintRules : vueOxlintRules),
      ...(strict.enable ? strictTsOxlintRules : {}),
      ...(!isLib && strictVue ? strictVueOxlintRules : {}),
    },
  };
}
