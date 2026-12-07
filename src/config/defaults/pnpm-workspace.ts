import type { PnpmWorkspaceConfig } from '../types.ts';

/** 默认 pnpm 12 供应链安全配置，由 init 同步写入 pnpm-workspace.yaml。 */
export const defaultPnpmWorkspace: PnpmWorkspaceConfig = {
  minimumReleaseAge: 1440,
  trustPolicy: 'no-downgrade',
  blockExoticSubdeps: true,
};
