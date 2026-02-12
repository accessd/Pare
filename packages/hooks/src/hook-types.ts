/**
 * TypeScript types for Claude Code hooks.
 *
 * Claude Code hooks allow intercepting tool calls before execution.
 * Reference: https://www.aihero.dev/this-hook-stops-claude-code-running-dangerous-git-commands
 */

/**
 * Input provided to a tool call.
 * For bash/Bash tools, the command is in the `command` field.
 */
export interface ToolInput {
  /** The command to execute (for bash/Bash tools) */
  command?: string;
  /** Other tool-specific input fields */
  [key: string]: unknown;
}

/**
 * The tool use event passed to PreToolUse hooks.
 */
export interface ToolUseEvent {
  /** Name of the tool being called (e.g., "bash", "Bash") */
  tool_name: string;
  /** Input parameters for the tool */
  tool_input: ToolInput;
}

/**
 * Result of a hook execution.
 * - undefined/null: approve (allow tool to proceed unchanged)
 * - { "continue": "deny" }: block the tool call
 * - { "continue": "modify", "tool_input": {...} }: modify the tool input
 */
export interface HookResult {
  /** Action to take: "deny" blocks the call, "modify" changes the input */
  continue?: "deny" | "modify";
  /** Modified tool input (only used when continue is "modify") */
  tool_input?: ToolInput;
  /** Reason for denying (shown to user when continue is "deny") */
  reason?: string;
}

/**
 * A PreToolUse hook function.
 * Called before a tool executes, can approve, deny, or modify the call.
 * Returns undefined/null to approve, or HookResult to deny/modify.
 */
export type PreToolUseHook = (event: ToolUseEvent) => HookResult | undefined;

/**
 * Configuration for a CLI wrapper hook.
 */
export interface CliWrapperHookConfig {
  /** The original CLI tool name to intercept (e.g., "git", "npm") */
  toolName: string;
  /** The wrapper command name (e.g., "pare-git", "pare-npm") */
  wrapperName: string;
  /** Optional: only intercept specific subcommands (e.g., ["status", "diff"]) */
  subcommands?: string[];
  /** Optional: exclude specific subcommands from interception */
  excludeSubcommands?: string[];
}

/**
 * Full Claude Code settings.json hook configuration.
 */
export interface ClaudeCodeHooksConfig {
  /** Hooks configuration object */
  hooks?: {
    /** PreToolUse hook file path */
    PreToolUse?: string;
  };
}
