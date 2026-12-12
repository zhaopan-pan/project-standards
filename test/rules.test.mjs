import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  createDefaultConfig,
  defaultCommitfmtConfig,
  defaultOxfmtConfig,
  defaultVueTemplateRules,
  strictVueTemplateRules,
} from '../dist/config.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const cliPath = resolve(repoRoot, 'dist', 'cli.mjs');

/**
 * 创建带临时 Git 仓库的沙箱目录，用于端到端运行 pstd CLI。
 * @param {string} configSource - project-standards.config.mjs 内容。
 * @param {Record<string, string>} files - 待写入的相对路径与文件内容映射。
 * @returns {string} 临时仓库根目录。
 */
function createTempRepo(configSource, files) {
  const dir = mkdtempSync(resolve(tmpdir(), 'pstd-rules-test-'));
  const init = spawnSync('git', ['init', '--quiet'], { cwd: dir, encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  writeFileSync(resolve(dir, 'project-standards.config.mjs'), configSource);
  for (const [relPath, content] of Object.entries(files)) {
    const full = resolve(dir, relPath);
    mkdirSync(resolve(full, '..'), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

/**
 * 在指定目录运行 pstd CLI 并捕获标准输出、标准错误和退出码。
 * @param {string} cwd - 运行目录。
 * @param {string[]} args - CLI 参数。
 * @returns {{ status: number | null; stdout: string; stderr: string }} 执行结果。
 */
function runCli(cwd, args) {
  const result = spawnSync(process.execPath, [cliPath, ...args], { cwd, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

describe('配置与严格模式解析', () => {
  it('lib 默认配置保持严格库规则且 strict 默认关闭', () => {
    const config = createDefaultConfig('lib');
    assert.equal(config.mode, 'lib');
    assert.deepEqual(config.strict, { enable: false, vue: false });
    assert.equal(config.oxlint.rules?.['typescript/no-explicit-any'], 'error');
    assert.equal(config.oxlint.rules?.['eslint/eqeqeq']?.[0], 'error');
    assert.equal(config.oxlint.rules?.['eslint/no-extra-boolean-cast'], 'off');
    assert.equal(config.oxlint.rules?.['eslint/no-unused-expressions'], 'off');
    assert.equal(config.oxlint.rules?.['eslint/no-useless-escape'], 'off');
    assert.equal(config.oxlint.rules?.['eslint/no-async-promise-executor'], 'off');
    assert.equal(config.vueTemplateLint.enabled, false);
  });

  it('vue 模式支持独立开关 strict.enable 与 strict.vue', () => {
    const normal = createDefaultConfig('vue');
    assert.equal(normal.oxlint.rules?.['typescript/no-explicit-any'], 'warn');
    assert.equal(normal.oxlint.rules?.['vue/max-props'], undefined);
    assert.equal(normal.vueTemplateLint.enabled, true);
    assert.equal(normal.vueTemplateLint.rules['vue/component-name-in-template-casing'], undefined);

    const strictTsOnly = createDefaultConfig('vue', { enable: true });
    assert.deepEqual(strictTsOnly.strict, { enable: true, vue: false });
    assert.equal(strictTsOnly.oxlint.rules?.['typescript/no-explicit-any'], 'error');
    assert.equal(strictTsOnly.oxlint.rules?.['vue/max-props'], undefined);
    assert.equal(strictTsOnly.vueTemplateLint.rules['vue/component-name-in-template-casing'], undefined);

    const strictVueOnly = createDefaultConfig('vue', { enable: false, vue: true });
    assert.deepEqual(strictVueOnly.strict, { enable: false, vue: true });
    assert.equal(strictVueOnly.oxlint.rules?.['typescript/no-explicit-any'], 'warn');
    assert.deepEqual(strictVueOnly.oxlint.rules?.['vue/max-props'], ['error', { maxProps: 12 }]);
    assert.deepEqual(strictVueOnly.vueTemplateLint.rules['vue/component-name-in-template-casing'], ['error', 'PascalCase']);
    assert.deepEqual(strictVueOnly.vueTemplateLint.rules['vue/block-order'], [
      'error',
      { order: [['script', 'template'], 'style'] },
    ]);

    const strictAll = createDefaultConfig('vue', { enable: true, vue: true });
    assert.equal(strictAll.oxlint.rules?.['typescript/no-explicit-any'], 'error');
    assert.deepEqual(strictAll.oxlint.rules?.['vue/max-props'], ['error', { maxProps: 12 }]);
    for (const ruleName of Object.keys(strictVueTemplateRules)) {
      assert.deepEqual(strictAll.vueTemplateLint.rules[ruleName], strictVueTemplateRules[ruleName]);
    }
  });

  it('Oxfmt 与 Commitfmt 默认配置对齐 eslint-config-with-prettier', () => {
    assert.equal(defaultOxfmtConfig.printWidth, 130);
    assert.equal(defaultOxfmtConfig.singleQuote, true);
    assert.equal(defaultOxfmtConfig.jsxSingleQuote, true);
    assert.equal(defaultOxfmtConfig.bracketSameLine, false);
    assert.equal(defaultOxfmtConfig.trailingComma, 'es5');
    assert.equal(defaultOxfmtConfig.arrowParens, 'avoid');
    assert.equal(defaultOxfmtConfig.endOfLine, 'lf');
    assert.equal(defaultOxfmtConfig.sortPackageJson, false);
    assert.equal(defaultOxfmtConfig.vueIndentScriptAndStyle, false);

    assert.deepEqual(defaultVueTemplateRules['vue/no-unused-vars'], ['error', { ignorePattern: '^_' }]);
    assert.equal(defaultVueTemplateRules['vue/multi-word-component-names'], 'off');
    assert.equal(defaultVueTemplateRules['vue/no-v-model-argument'], undefined);
    assert.equal(defaultVueTemplateRules['vue/no-multiple-template-root'], undefined);
    assert.equal(
      Object.keys(defaultVueTemplateRules).some(rule => rule.startsWith('vue/no-deprecated-')),
      false
    );

    const lintConfig = defaultCommitfmtConfig.lint;
    assert.ok(lintConfig && typeof lintConfig === 'object' && !Array.isArray(lintConfig));
    const header = lintConfig.header;
    assert.ok(header && typeof header === 'object' && !Array.isArray(header));
    assert.ok(Array.isArray(header['type-enum']) && header['type-enum'].includes('lang'));
  });

  it('非法 strict 配置会给出明确错误', () => {
    const dir = createTempRepo(`export default { mode: 'vue', strict: { enabled: true } };\n`, {});
    try {
      const res = runCli(dir, ['lint']);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /strict 包含未知配置项 enabled/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('Oxlint / Oxfmt / Vue 模板规则端到端校验', () => {
  it('校验核心 ESLint 规则（eqeqeq、allowEmptyCatch、显式关闭的 correctness 规则）', () => {
    const dir = createTempRepo(`export default { mode: 'vue', denyWarnings: false };\n`, {
      'src/ok.ts': [
        'export function run(val: unknown): Promise<boolean> {',
        '  try {',
        '    const x = !!val;',
        '    const escaped = /\\a/.test("a");',
        '    x && console.log(escaped);',
        '    return new Promise(async resolve => resolve(x));',
        '  } catch {}',
        '  return Promise.resolve(false);',
        '}',
        '',
      ].join('\n'),
      'src/bad.ts': 'export const eq = (a: number, b: number) => a == b;\n',
      'src/empty.ts': 'export function emptyBlock(flag: boolean): void { if (flag) {} }\n',
    });
    try {
      const okRes = runCli(dir, ['lint', 'src/ok.ts']);
      assert.equal(okRes.status, 0, `${okRes.stdout}\n${okRes.stderr}`);

      const badRes = runCli(dir, ['lint', 'src/bad.ts']);
      assert.notEqual(badRes.status, 0);
      assert.match(`${badRes.stdout}\n${badRes.stderr}`, /eqeqeq/);

      const emptyRes = runCli(dir, ['lint', 'src/empty.ts']);
      assert.notEqual(emptyRes.status, 0);
      assert.match(`${emptyRes.stdout}\n${emptyRes.stderr}`, /no-empty/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('strict.enable 在 vue 模式下将 no-explicit-any 从 warn 升级为 error', () => {
    const sample = 'export const value: any = 1;\n';
    const normalDir = createTempRepo(`export default { mode: 'vue', denyWarnings: false };\n`, {
      'src/any.ts': sample,
    });
    const strictDir = createTempRepo(`export default { mode: 'vue', denyWarnings: false, strict: { enable: true } };\n`, {
      'src/any.ts': sample,
    });
    try {
      const normalRes = runCli(normalDir, ['lint', 'src/any.ts']);
      assert.equal(normalRes.status, 0, `${normalRes.stdout}\n${normalRes.stderr}`);

      const strictRes = runCli(strictDir, ['lint', 'src/any.ts']);
      assert.notEqual(strictRes.status, 0);
      assert.match(`${strictRes.stdout}\n${strictRes.stderr}`, /no-explicit-any/);
    } finally {
      rmSync(normalDir, { recursive: true, force: true });
      rmSync(strictDir, { recursive: true, force: true });
    }
  });

  it('Vue 模板普通模式支持 _ 前缀忽略与 comment-directive，并捕获模板错误', () => {
    const dir = createTempRepo(`export default { mode: 'vue', denyWarnings: false };\n`, {
      'src/Card.vue': [
        '<script setup lang="ts">',
        'const items = ["a", "b"];',
        'const rawHtml = "<b>ok</b>";',
        '</script>',
        '',
        '<template>',
        '  <ul>',
        '    <li v-for="(_item, idx) in items" :key="idx">{{ idx }}</li>',
        '  </ul>',
        '  <!-- eslint-disable-next-line vue/no-v-html -->',
        '  <div v-html="rawHtml" />',
        '</template>',
        '',
      ].join('\n'),
      'src/BadTemplate.vue': [
        '<script setup lang="ts">',
        'const items = ["a", "b"];',
        '</script>',
        '',
        '<template>',
        '  <div v-for="item in items">no key</div>',
        '</template>',
        '',
      ].join('\n'),
    });
    try {
      const okRes = runCli(dir, ['lint', 'src/Card.vue']);
      assert.equal(okRes.status, 0, `${okRes.stdout}\n${okRes.stderr}`);

      const badRes = runCli(dir, ['lint', 'src/BadTemplate.vue']);
      assert.notEqual(badRes.status, 0);
      assert.match(`${badRes.stdout}\n${badRes.stderr}`, /vue\/require-v-for-key/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('strict.vue 启用组件大驼峰、块顺序、文件名匹配、最大模板深度、稀疏数组与最大 props 校验', () => {
    const dir = createTempRepo(`export default { mode: 'vue', denyWarnings: false, strict: { enable: false, vue: true } };\n`, {
      'src/GoodPanel.vue': [
        '<script setup lang="ts">',
        'import ChildBox from "./ChildBox.vue";',
        'defineOptions({ name: "GoodPanel" });',
        'defineProps<{ title: string }>();',
        '</script>',
        '',
        '<template>',
        '  <section>',
        '    <ChildBox :title="title" />',
        '  </section>',
        '</template>',
        '',
        '<style scoped>',
        'section { display: block; }',
        '</style>',
        '',
      ].join('\n'),
      'src/BadPanel.vue': [
        '<style scoped>',
        'div { color: red; }',
        '</style>',
        '',
        '<script setup lang="ts">',
        'import ChildBox from "./ChildBox.vue";',
        'defineOptions({ name: "WrongPanelName" });',
        'defineProps<{',
        '  p1?: string; p2?: string; p3?: string; p4?: string; p5?: string; p6?: string;',
        '  p7?: string; p8?: string; p9?: string; p10?: string; p11?: string; p12?: string; p13?: string;',
        '}>();',
        '</script>',
        '',
        '<template>',
        '  <div>',
        '    <child-box :list="[1, , 3]" />',
        '    <div><div><div><div><div><div><div><div><span>deep</span></div></div></div></div></div></div></div></div>',
        '  </div>',
        '</template>',
        '',
      ].join('\n'),
    });
    try {
      const okRes = runCli(dir, ['lint', 'src/GoodPanel.vue']);
      assert.equal(okRes.status, 0, `${okRes.stdout}\n${okRes.stderr}`);

      const badRes = runCli(dir, ['lint', 'src/BadPanel.vue']);
      assert.notEqual(badRes.status, 0);
      const output = `${badRes.stdout}\n${badRes.stderr}`;
      assert.match(output, /max-props/);
      assert.match(output, /vue\/component-name-in-template-casing/);
      assert.match(output, /vue\/block-order/);
      assert.match(output, /vue\/max-template-depth/);
      assert.match(output, /vue\/no-sparse-arrays/);
      assert.match(output, /vue\/match-component-file-name/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('Oxfmt 格式化遵循单引号、无括号单参数、bracketSameLine: false 且不重排 package.json', () => {
    const originalPkg = JSON.stringify({ version: '1.0.0', name: 'demo' }, null, 2) + '\n';
    const dir = createTempRepo(`export default { mode: 'vue' };\n`, {
      'package.json': originalPkg,
      'src/sample.ts': 'export const fn = (x: number) => { return "hello" }\n',
    });
    try {
      const fmtRes = runCli(dir, ['format', 'package.json', 'src/sample.ts']);
      assert.equal(fmtRes.status, 0, `${fmtRes.stdout}\n${fmtRes.stderr}`);

      const formattedPkg = readFileSync(resolve(dir, 'package.json'), 'utf8');
      assert.equal(formattedPkg, originalPkg);

      const formattedTs = readFileSync(resolve(dir, 'src/sample.ts'), 'utf8');
      assert.match(formattedTs, /'hello';/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('Commitfmt 支持 lang 提交类型', () => {
    const dir = createTempRepo(`export default { mode: 'vue' };\n`, {
      COMMIT_MSG_OK: 'lang: update zh-CN translations\n',
      COMMIT_MSG_BAD: 'bad commit header without type\n',
    });
    try {
      const okRes = runCli(dir, ['commit-message', 'COMMIT_MSG_OK']);
      assert.equal(okRes.status, 0, `${okRes.stdout}\n${okRes.stderr}`);

      const badRes = runCli(dir, ['commit-message', 'COMMIT_MSG_BAD']);
      assert.notEqual(badRes.status, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
