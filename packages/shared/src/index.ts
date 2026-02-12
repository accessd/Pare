// MCP/Tool utilities (existing)
export { dualOutput, estimateTokens, compactDualOutput } from "./output.js";
export { run, escapeCmdArg, type RunResult, type RunOptions } from "./runner.js";
export { stripAnsi } from "./ansi.js";
export { assertNoFlagInjection, assertAllowedCommand } from "./validation.js";
export { INPUT_LIMITS } from "./limits.js";
export { sanitizeErrorOutput } from "./sanitize.js";
export type { ToolOutput } from "./types.js";

// CLI wrapper utilities (new)
export { parseCliArgs, type ParseResult } from "./cli-parser.js";
export { outputJson, outputError, outputErrorFromException } from "./cli-output.js";
export type { CliArgs, CliResult, CliError, CliOutput } from "./cli-types.js";
