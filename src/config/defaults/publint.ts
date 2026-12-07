import type { ProjectMode, PublintConfig } from '../types.ts';

/**
 * 按项目模式生成默认的 publint 配置。
 * @param {ProjectMode} mode - 项目模式（lib 模式默认开启，vue 模式默认关闭）。
 * @returns {Required<PublintConfig>} publint 默认配置。
 */
export function createPublintDefaultConfig(mode: ProjectMode): Required<PublintConfig> {
  return {
    enabled: mode === 'lib',
    strict: false,
    level: 'warning',
    checkPrivate: false,
  };
}
