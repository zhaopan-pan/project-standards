import type { ProjectMode, VueTemplateLintConfig, VueTemplateRuleEntry } from '../types.ts';

/** 仅针对 Vue 模板语义与安全的 eslint-plugin-vue 规则（与 Oxlint/Oxfmt 零重叠）。 */
export const defaultVueTemplateRules: Record<string, VueTemplateRuleEntry> = {
  // 模板语法与指令正确性
  'vue/no-parsing-error': 'error',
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
  // 模板常见缺陷与性能隐患
  'vue/require-v-for-key': 'error',
  'vue/no-use-v-if-with-v-for': 'error',
  'vue/no-duplicate-attributes': 'error',
  'vue/no-dupe-v-else-if': 'error',
  'vue/no-template-key': 'error',
  'vue/no-textarea-mustache': 'error',
  'vue/no-unused-vars': 'error',
  'vue/no-unused-components': 'warn',
  'vue/no-mutating-props': 'error',
  'vue/no-v-text-v-html-on-component': 'error',
  'vue/require-component-is': 'error',
  'vue/no-v-for-template-key-on-child': 'error',
  'vue/no-useless-v-bind': 'warn',
  'vue/no-lone-template': 'warn',
  'vue/no-template-shadow': 'warn',
  // Vue 2 已废弃模板语法检查
  'vue/no-deprecated-slot-attribute': 'error',
  'vue/no-deprecated-slot-scope-attribute': 'error',
  'vue/no-deprecated-v-bind-sync': 'error',
  'vue/no-deprecated-v-on-native-modifier': 'error',
  'vue/no-deprecated-filter': 'error',
  'vue/no-deprecated-dollar-listeners-api': 'error',
  'vue/no-deprecated-dollar-scopedslots-api': 'error',
  // XSS / CRA 安全提醒
  'vue/no-v-html': 'warn',
};

/**
 * 按项目模式生成默认的 Vue 模板 ESLint 配置。
 * @param {ProjectMode} mode - 项目模式（vue 模式默认开启，lib 模式默认关闭）。
 * @returns {Required<VueTemplateLintConfig>} Vue 模板校验默认配置。
 */
export function createVueTemplateLintDefaultConfig(mode: ProjectMode): Required<VueTemplateLintConfig> {
  return {
    enabled: mode === 'vue',
    rules: {},
    ignorePatterns: [],
  };
}
