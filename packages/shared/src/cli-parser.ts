import { z } from "zod";
import type { CliArgs } from "./cli-types.js";

/**
 * Parse result - either valid args or validation errors.
 */
export type ParseResult<T extends z.ZodTypeAny> =
  | { success: true; args: CliArgs<T> }
  | { success: false; errors: string[] };

/**
 * Parses CLI arguments (typically from process.argv) against a Zod schema.
 *
 * Expects arguments in the form: key=value or --key=value or --key value
 * Boolean flags: --flag (sets to true) or --no-flag (sets to false)
 *
 * @param argv - Array of CLI arguments (e.g., process.argv.slice(2))
 * @param schema - Zod schema to validate against
 * @returns Parsed and validated arguments or validation errors
 *
 * @example
 * ```ts
 * const schema = z.object({
 *   path: z.string(),
 *   verbose: z.boolean().default(false),
 * });
 *
 * const result = parseCliArgs(process.argv.slice(2), schema);
 * if (result.success) {
 *   console.log(result.args.path);
 * }
 * ```
 */
export function parseCliArgs<T extends z.ZodTypeAny>(argv: string[], schema: T): ParseResult<T> {
  const raw: Record<string, unknown> = {};
  let i = 0;

  while (i < argv.length) {
    const arg = argv[i];

    // Handle --key=value or key=value
    if (arg.includes("=")) {
      const eqIndex = arg.indexOf("=");
      let key = arg.slice(0, eqIndex);
      const value = arg.slice(eqIndex + 1);

      // Strip leading dashes
      key = key.replace(/^--?/, "");
      raw[key] = parseValue(value);
      i++;
      continue;
    }

    // Handle --no-flag (boolean false)
    if (arg.startsWith("--no-")) {
      const key = arg.slice(5);
      raw[key] = false;
      i++;
      continue;
    }

    // Handle --flag or -f (boolean true or key with next value)
    if (arg.startsWith("-")) {
      const key = arg.replace(/^--?/, "");

      // Check if next arg is a value (not starting with -)
      const nextArg = argv[i + 1];
      if (nextArg !== undefined && !nextArg.startsWith("-")) {
        raw[key] = parseValue(nextArg);
        i += 2;
      } else {
        // Boolean flag
        raw[key] = true;
        i++;
      }
      continue;
    }

    // Positional argument - store as _positional array
    if (!raw._positional) {
      raw._positional = [];
    }
    (raw._positional as unknown[]).push(parseValue(arg));
    i++;
  }

  // Validate with Zod
  const result = schema.safeParse(raw);

  if (result.success) {
    return { success: true, args: result.data as CliArgs<T> };
  }

  // Format Zod errors into readable messages
  // Zod 4 uses 'issues' instead of 'errors'
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.map(String).join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });

  return { success: false, errors };
}

/**
 * Attempts to parse a string value into its appropriate type.
 * Handles numbers, booleans, and JSON arrays/objects.
 */
function parseValue(value: string): unknown {
  // Boolean
  if (value === "true") return true;
  if (value === "false") return false;

  // Number (only if it's a valid finite number)
  const num = Number(value);
  if (!Number.isNaN(num) && Number.isFinite(num) && value.trim() !== "") {
    return num;
  }

  // JSON array or object
  if (
    (value.startsWith("[") && value.endsWith("]")) ||
    (value.startsWith("{") && value.endsWith("}"))
  ) {
    try {
      return JSON.parse(value);
    } catch {
      // Not valid JSON, return as string
    }
  }

  return value;
}
