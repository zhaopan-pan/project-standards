import type { ProjectMode, StrictConfig, VueTemplateLintConfig, VueTemplateRuleEntry } from '../types.ts';

/**
 * 仅针对 Vue 模板语义、指令与安全的 eslint-plugin-vue 规则（对齐 flat/recommended 非布局规则，与 Oxlint/Oxfmt 零重叠）。
 */
export const defaultVueTemplateRules: Record<string, VueTemplateRuleEntry> = {
  // 模板注释指令与 JSX 变量识别
  'vue/comment-directive': 'error',
  'vue/jsx-uses-vars': 'error',
  // 模板语法与指令正确性
  'vue/no-parsing-error': 'error',
  'vue/valid-attribute-name': 'error',
  'vue/valid-template-root': 'error',
  'vue/valid-v-if': 'error',
  'vue/valid-v-else-if': 'error',
  'vue/valid-v-else': 'error',
  'vue/valid-v-for': 'error',
  'vue/valid-v-model': 'error',
  'vue/valid-v-bind': 'error',
  'vue/valid-v-on': 'error',
  'vue/valid-v-slot': 'error',
  'vue/valid-v-show': 'error',
  'vue/valid-v-once': 'error',
  'vue/valid-v-html': 'error',
  'vue/valid-v-text': 'error',
  'vue/valid-v-cloak': 'error',
  'vue/valid-v-pre': 'error',
  'vue/valid-v-memo': 'error',
  'vue/valid-v-is': 'error',
  // 模板常见缺陷与语义检查
  'vue/require-v-for-key': 'error',
  'vue/no-use-v-if-with-v-for': 'error',
  'vue/no-duplicate-attributes': 'error',
  'vue/no-dupe-v-else-if': 'error',
  'vue/no-template-key': 'error',
  'vue/no-textarea-mustache': 'error',
  'vue/no-child-content': 'error',
  'vue/no-unused-vars': ['error', { ignorePattern: '^_' }],
  'vue/no-unused-components': 'error',
  'vue/no-mutating-props': 'error',
  'vue/no-ref-as-operand': 'error',
  'vue/no-use-computed-property-like-method': 'error',
  'vue/no-useless-template-attributes': 'error',
  'vue/no-v-text-v-html-on-component': 'error',
  'vue/require-component-is': 'error',
  'vue/require-toggle-inside-transition': 'error',
  'vue/require-valid-default-prop': 'error',
  'vue/use-v-on-exact': 'error',
  'vue/no-v-for-template-key-on-child': 'error',
  // Vue 3 推荐实践（非布局类，避免与 Oxfmt 冲突）
  'vue/no-useless-v-bind': 'warn',
  'vue/no-lone-template': 'warn',
  'vue/no-template-shadow': 'warn',
  'vue/one-component-per-file': 'warn',
  'vue/require-explicit-emits': 'warn',
  'vue/order-in-components': 'warn',
  'vue/this-in-template': 'warn',
  'vue/html-end-tags': 'warn',
  'vue/attribute-hyphenation': 'warn',
  'vue/v-bind-style': 'warn',
  'vue/v-on-style': 'warn',
  'vue/v-slot-style': 'warn',
  'vue/v-on-event-hyphenation': ['warn', 'always', { autofix: true }],
  'vue/attributes-order': 'warn',
  'vue/block-order': 'warn',
  // XSS / CRA 安全提醒
  'vue/no-v-html': 'warn',
  // 与 eslint-config-with-prettier 保持一致的显式放宽项
  'vue/multi-word-component-names': 'off',
};

/**
 * 开启 strict.vue 时的 Vue 模板严格规则（对齐 eslint-config-with-prettier/src/lib/eslint/vue.ts 的 strictVue；
 * 其中 vue/max-props 由 Oxlint 原生执行以保持零重叠）。
 */
export const strictVueTemplateRules: Record<string, VueTemplateRuleEntry> = {
  'vue/multi-word-component-names': 'off',
  // 在模板中强制执行组件命名风格（PascalCase）
  'vue/component-name-in-template-casing': ['error', 'PascalCase'],
  // 在 options 中强制执行组件选项名称风格（PascalCase）
  'vue/component-options-name-casing': ['error', 'PascalCase'],
  // 强制每个块的最大行数，提升可维护性并降低复杂度
  'vue/max-lines-per-block': [
    'error',
    {
      script: 500,
      template: 200,
      style: 200,
      skipBlankLines: true,
    },
  ],
  // 强制模板的最大嵌套深度
  'vue/max-template-depth': [
    'error',
    {
      maxDepth: 8,
    },
  ],
  // 在 <template> 中禁止条件中的常量表达式
  'vue/no-constant-condition': 'warn',
  // 强制组件顶层元素的顺序：script/template 在前，style 在后
  'vue/block-order': [
    'error',
    {
      order: [['script', 'template'], 'style'],
    },
  ],
  // 在 <template> 中禁止稀疏数组
  'vue/no-sparse-arrays': 'error',
  // 要求组件名称属性与其文件名匹配
  'vue/match-component-file-name': [
    'error',
    {
      extensions: ['vue', 'tsx'],
      shouldMatchCase: true,
    },
  ],
};

/**
 * 按项目模式与严格模式生成默认的 Vue 模板 ESLint 配置。
 * @param {ProjectMode} mode - 项目模式（vue 模式默认开启，lib 模式默认关闭）。
 * @param {StrictConfig} [strict] - 严格模式配置。
 * @returns {Required<VueTemplateLintConfig>} Vue 模板校验默认配置。
 */
export function createVueTemplateLintDefaultConfig(
  mode: ProjectMode,
  strict: StrictConfig = { enable: false, vue: false }
): Required<VueTemplateLintConfig> {
  return {
    enabled: mode === 'vue',
    rules: {
      ...defaultVueTemplateRules,
      ...(strict.vue ? strictVueTemplateRules : {}),
    },
    ignorePatterns: [],
  };
}
