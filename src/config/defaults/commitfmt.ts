import type { ResolvedConfig } from '../types.ts';

/** 内置 Commitfmt 默认提交信息校验规则。 */
export const defaultCommitfmtConfig: ResolvedConfig['commitfmt'] = {
  lint: {
    header: {
      // 项目可以替换这一整组允许的提交类型。
      'type-enum': [
        'feat',
        'lang',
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
};
