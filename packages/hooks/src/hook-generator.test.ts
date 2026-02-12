import { describe, it, expect } from "vitest";
import {
  parseCommand,
  extractSubcommand,
  shouldIntercept,
  rewriteCommand,
  createCliWrapperHook,
  createMultiToolHook,
} from "./hook-generator.js";
import type { CliWrapperHookConfig, ToolUseEvent } from "./hook-types.js";

describe("parseCommand", () => {
  it("parses simple command with arguments", () => {
    const result = parseCommand("git status");
    expect(result).toEqual({ tool: "git", args: "status" });
  });

  it("parses command with multiple arguments", () => {
    const result = parseCommand("git commit -m 'message'");
    expect(result).toEqual({ tool: "git", args: "commit -m 'message'" });
  });

  it("parses command with no arguments", () => {
    const result = parseCommand("git");
    expect(result).toEqual({ tool: "git", args: "" });
  });

  it("handles leading/trailing whitespace", () => {
    const result = parseCommand("  git status  ");
    expect(result).toEqual({ tool: "git", args: "status" });
  });

  it("returns null for empty string", () => {
    expect(parseCommand("")).toBeNull();
    expect(parseCommand("   ")).toBeNull();
  });

  it("handles tabs as whitespace", () => {
    const result = parseCommand("git\tstatus");
    expect(result).toEqual({ tool: "git", args: "status" });
  });
});

describe("extractSubcommand", () => {
  it("extracts first positional argument", () => {
    expect(extractSubcommand("status")).toBe("status");
    expect(extractSubcommand("commit -m 'msg'")).toBe("commit");
  });

  it("skips flags to find subcommand", () => {
    expect(extractSubcommand("--verbose status")).toBe("status");
    expect(extractSubcommand("-v --all status")).toBe("status");
  });

  it("returns null for empty args", () => {
    expect(extractSubcommand("")).toBeNull();
    expect(extractSubcommand("  ")).toBeNull();
  });

  it("returns null if only flags present", () => {
    expect(extractSubcommand("--help")).toBeNull();
    expect(extractSubcommand("-v --verbose")).toBeNull();
  });
});

describe("shouldIntercept", () => {
  it("intercepts all commands by default", () => {
    const config: CliWrapperHookConfig = {
      toolName: "git",
      wrapperName: "pare-git",
    };
    expect(shouldIntercept("status", config)).toBe(true);
    expect(shouldIntercept("commit", config)).toBe(true);
    expect(shouldIntercept(null, config)).toBe(true);
  });

  it("only intercepts specified subcommands", () => {
    const config: CliWrapperHookConfig = {
      toolName: "git",
      wrapperName: "pare-git",
      subcommands: ["status", "diff"],
    };
    expect(shouldIntercept("status", config)).toBe(true);
    expect(shouldIntercept("diff", config)).toBe(true);
    expect(shouldIntercept("commit", config)).toBe(false);
    expect(shouldIntercept(null, config)).toBe(false);
  });

  it("excludes specified subcommands", () => {
    const config: CliWrapperHookConfig = {
      toolName: "git",
      wrapperName: "pare-git",
      excludeSubcommands: ["push", "force-push"],
    };
    expect(shouldIntercept("status", config)).toBe(true);
    expect(shouldIntercept("push", config)).toBe(false);
    expect(shouldIntercept("force-push", config)).toBe(false);
    expect(shouldIntercept(null, config)).toBe(true);
  });
});

describe("rewriteCommand", () => {
  it("rewrites tool name to wrapper", () => {
    expect(rewriteCommand("git status", "git", "pare-git")).toBe("pare-git status");
  });

  it("rewrites tool at start of command", () => {
    expect(rewriteCommand("npm install", "npm", "pare-npm")).toBe("pare-npm install");
  });

  it("does not rewrite similar tool names", () => {
    // Should not change 'github' when looking for 'git'
    const result = rewriteCommand("github-cli auth", "git", "pare-git");
    expect(result).toBe("github-cli auth");
  });

  it("handles tool name as only content", () => {
    expect(rewriteCommand("git", "git", "pare-git")).toBe("pare-git");
  });

  it("preserves command arguments", () => {
    expect(rewriteCommand("git commit -m 'test'", "git", "pare-git")).toBe(
      "pare-git commit -m 'test'",
    );
  });
});

describe("createCliWrapperHook", () => {
  const config: CliWrapperHookConfig = {
    toolName: "git",
    wrapperName: "pare-git",
  };
  const hook = createCliWrapperHook(config);

  it("intercepts and rewrites bash git commands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "git status" },
    };
    const result = hook(event);
    expect(result).toEqual({
      continue: "modify",
      tool_input: { command: "pare-git status" },
    });
  });

  it("intercepts Bash tool (capital B)", () => {
    const event: ToolUseEvent = {
      tool_name: "Bash",
      tool_input: { command: "git diff" },
    };
    const result = hook(event);
    expect(result).toEqual({
      continue: "modify",
      tool_input: { command: "pare-git diff" },
    });
  });

  it("ignores non-bash tools", () => {
    const event: ToolUseEvent = {
      tool_name: "read_file",
      tool_input: { path: "/some/file" },
    };
    expect(hook(event)).toBeUndefined();
  });

  it("ignores commands for other tools", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "npm install" },
    };
    expect(hook(event)).toBeUndefined();
  });

  it("ignores non-string commands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      // Test runtime behavior with unexpected input type
      tool_input: { command: 123 as unknown as string },
    };
    expect(hook(event)).toBeUndefined();
  });

  it("preserves other tool_input fields when modifying", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "git status", timeout: 30000 },
    };
    const result = hook(event);
    expect(result).toEqual({
      continue: "modify",
      tool_input: { command: "pare-git status", timeout: 30000 },
    });
  });
});

describe("createCliWrapperHook with subcommand filtering", () => {
  const config: CliWrapperHookConfig = {
    toolName: "git",
    wrapperName: "pare-git",
    subcommands: ["status", "diff", "log"],
  };
  const hook = createCliWrapperHook(config);

  it("intercepts allowed subcommands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "git status" },
    };
    expect(hook(event)?.continue).toBe("modify");
  });

  it("ignores non-allowed subcommands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "git push origin main" },
    };
    expect(hook(event)).toBeUndefined();
  });
});

describe("createMultiToolHook", () => {
  const configs: CliWrapperHookConfig[] = [
    { toolName: "git", wrapperName: "pare-git" },
    { toolName: "npm", wrapperName: "pare-npm" },
  ];
  const hook = createMultiToolHook(configs);

  it("intercepts git commands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "git status" },
    };
    const result = hook(event);
    expect(result?.tool_input?.command).toBe("pare-git status");
  });

  it("intercepts npm commands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "npm install lodash" },
    };
    const result = hook(event);
    expect(result?.tool_input?.command).toBe("pare-npm install lodash");
  });

  it("ignores other commands", () => {
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "ls -la" },
    };
    expect(hook(event)).toBeUndefined();
  });

  it("returns first matching hook result", () => {
    // If both hooks could match, the first one wins
    const event: ToolUseEvent = {
      tool_name: "bash",
      tool_input: { command: "git status" },
    };
    const result = hook(event);
    expect(result?.tool_input?.command).toBe("pare-git status");
  });
});
