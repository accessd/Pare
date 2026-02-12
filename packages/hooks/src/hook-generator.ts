/**
 * Hook generator for CLI wrapper tools.
 *
 * Creates PreToolUse hook functions that intercept CLI commands
 * and rewrite them to use Pare wrappers.
 */

import type {
  CliWrapperHookConfig,
  HookResult,
  PreToolUseHook,
  ToolUseEvent,
} from "./hook-types.js";

/**
 * Bash tool names that Claude Code uses.
 */
const BASH_TOOLS = ["bash", "Bash"];

/**
 * Parse a bash command to extract the CLI tool and its arguments.
 *
 * @param command - The full bash command string
 * @returns Object with tool name and remaining arguments, or null if not parseable
 */
export function parseCommand(command: string): { tool: string; args: string } | null {
  const trimmed = command.trim();
  if (!trimmed) return null;

  // Split on first whitespace to get the command/tool
  const firstSpaceIndex = trimmed.search(/\s/);
  if (firstSpaceIndex === -1) {
    // Just a tool name with no arguments
    return { tool: trimmed, args: "" };
  }

  const tool = trimmed.slice(0, firstSpaceIndex);
  const args = trimmed.slice(firstSpaceIndex + 1).trim();

  return { tool, args };
}

/**
 * Extract the subcommand from CLI arguments.
 *
 * @param args - The arguments after the tool name
 * @returns The first positional argument (subcommand), or null
 */
export function extractSubcommand(args: string): string | null {
  const trimmed = args.trim();
  if (!trimmed) return null;

  // Skip any flags at the start to find the first positional arg
  const parts = trimmed.split(/\s+/);
  for (const part of parts) {
    if (!part.startsWith("-")) {
      return part;
    }
  }

  return null;
}

/**
 * Check if a subcommand should be intercepted based on config.
 *
 * @param subcommand - The extracted subcommand
 * @param config - The hook configuration
 * @returns true if the command should be intercepted
 */
export function shouldIntercept(subcommand: string | null, config: CliWrapperHookConfig): boolean {
  // If specific subcommands are configured, only intercept those
  if (config.subcommands && config.subcommands.length > 0) {
    return subcommand !== null && config.subcommands.includes(subcommand);
  }

  // If excluded subcommands are configured, intercept everything except those
  if (config.excludeSubcommands && config.excludeSubcommands.length > 0) {
    return subcommand === null || !config.excludeSubcommands.includes(subcommand);
  }

  // Default: intercept all commands for this tool
  return true;
}

/**
 * Rewrite a command to use the Pare wrapper.
 *
 * @param command - Original command string
 * @param toolName - The original tool name
 * @param wrapperName - The wrapper to use instead
 * @returns The rewritten command
 */
export function rewriteCommand(command: string, toolName: string, wrapperName: string): string {
  // Create a regex that matches the tool name at word boundaries
  // This handles cases like "git status" but not "github"
  const regex = new RegExp(`(^|\\s)${escapeRegExp(toolName)}(\\s|$)`);
  return command.replace(regex, `$1${wrapperName}$2`);
}

/**
 * Escape special regex characters in a string.
 */
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Create a PreToolUse hook that intercepts a CLI tool and rewrites to use a wrapper.
 *
 * @param config - Configuration for the hook
 * @returns A PreToolUse hook function
 */
export function createCliWrapperHook(config: CliWrapperHookConfig): PreToolUseHook {
  return (event: ToolUseEvent): HookResult | undefined => {
    // Only intercept bash tool calls
    if (!BASH_TOOLS.includes(event.tool_name)) {
      return undefined;
    }

    const command = event.tool_input.command;
    if (typeof command !== "string") {
      return undefined;
    }

    // Parse the command to see if it's for our target tool
    const parsed = parseCommand(command);
    if (!parsed || parsed.tool !== config.toolName) {
      return undefined;
    }

    // Check if we should intercept this specific subcommand
    const subcommand = extractSubcommand(parsed.args);
    if (!shouldIntercept(subcommand, config)) {
      return undefined;
    }

    // Rewrite the command to use the wrapper
    const newCommand = rewriteCommand(command, config.toolName, config.wrapperName);

    return {
      continue: "modify",
      tool_input: {
        ...event.tool_input,
        command: newCommand,
      },
    };
  };
}

/**
 * Create a combined hook that handles multiple CLI tools.
 *
 * @param configs - Array of hook configurations
 * @returns A PreToolUse hook function that handles all configured tools
 */
export function createMultiToolHook(configs: CliWrapperHookConfig[]): PreToolUseHook {
  const hooks = configs.map(createCliWrapperHook);

  return (event: ToolUseEvent): HookResult | undefined => {
    for (const hook of hooks) {
      const result = hook(event);
      if (result !== undefined && result !== null) {
        return result;
      }
    }
    return undefined;
  };
}
