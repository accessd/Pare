import type { z } from "zod";

/**
 * Generic CLI arguments type - constrained to Zod schema output.
 */
export type CliArgs<T extends z.ZodTypeAny> = z.infer<T>;

/**
 * Successful CLI result with typed data.
 */
export interface CliResult<T> {
  success: true;
  data: T;
}

/**
 * CLI error with code and message.
 */
export interface CliError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Union type for CLI output - either success or error.
 */
export type CliOutput<T> = CliResult<T> | CliError;
