/**
 * Example: PreToolUse hook for git commands.
 *
 * This hook intercepts git commands in Claude Code and rewrites them
 * to use the pare-git wrapper, which provides structured output.
 *
 * Usage in Claude Code settings.json:
 * {
 *   "hooks": {
 *     "PreToolUse": "/path/to/this/file.js"
 *   }
 * }
 */

import { createCliWrapperHook } from "../hook-generator.js";
import type { HookResult, ToolUseEvent } from "../hook-types.js";

/**
 * Git wrapper hook configuration.
 * Intercepts all git commands and rewrites to pare-git.
 */
const gitHook = createCliWrapperHook({
  toolName: "git",
  wrapperName: "pare-git",
});

/**
 * The hook function exported for Claude Code.
 * This is the entry point that Claude Code will call.
 */
export default function hook(event: ToolUseEvent): HookResult | undefined {
  // gitHook returns HookResult | undefined, matching our signature
  return gitHook(event) ?? undefined;
}

// Also export as named export for testing
export { hook };
