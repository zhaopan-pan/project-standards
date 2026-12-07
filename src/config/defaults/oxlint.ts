import type { OxlintConfig } from 'oxlint';
import type { ProjectMode } from '../types.ts';

/** 所有模式共用的基础 Oxlint 规则。 */
export const baseOxlintRules: NonNullable<OxlintConfig['rules']> = {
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
  // 强制类型导入与常量断言，减少无效运行时依赖。
  'typescript/consistent-type-imports': 'error',
  'typescript/no-import-type-side-effects': 'error',
  'typescript/prefer-as-const': 'error',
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

/** Vue 3 应用（vue）模式下的 Oxlint 规则。 */
export const vueOxlintRules: NonNullable<OxlintConfig['rules']> = {
  ...baseOxlintRules,
  // 业务应用中显式 any 保留警告级别，避免阻塞迁移。
  'typescript/no-explicit-any': 'warn',
};

/**
 * 按项目模式生成默认的 Oxlint 配置。
 * @param {ProjectMode} mode - 项目模式（lib 或 vue）。
 * @returns {OxlintConfig} 对应模式的 Oxlint 默认配置。
 */
export function createOxlintDefaultConfig(mode: ProjectMode): OxlintConfig {
  const isLib = mode === 'lib';
  return {
    plugins: isLib ? ['eslint', 'typescript', 'unicorn', 'oxc'] : ['eslint', 'typescript', 'unicorn', 'oxc', 'vue'],
    // 确定性的代码问题按错误报告。
    categories: { correctness: 'error' },
    rules: isLib ? { ...libOxlintRules } : { ...vueOxlintRules },
  };
}
