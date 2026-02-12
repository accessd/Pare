/**
 * @paretools/hooks
 *
 * Claude Code PreToolUse hooks for Pare CLI wrappers.
 * These hooks intercept CLI commands and rewrite them to use Pare wrappers.
 */

// Types
export type {
  ToolInput,
  ToolUseEvent,
  HookResult,
  PreToolUseHook,
  CliWrapperHookConfig,
  ClaudeCodeHooksConfig,
} from "./hook-types.js";

// Hook generator functions
export {
  createCliWrapperHook,
  createMultiToolHook,
  parseCommand,
  extractSubcommand,
  shouldIntercept,
  rewriteCommand,
} from "./hook-generator.js";
