import { loadOxlintConfig } from '../dist/oxc.mjs';

// Oxc 从当前项目启动，在这里读取其自定义规则。
export default await loadOxlintConfig(process.cwd());
