import type { CliResult, CliError } from "./cli-types.js";

/**
 * Outputs a successful result as JSON to stdout.
 *
 * @param data - The data to output
 *
 * @example
 * ```ts
 * outputJson({ files: ['a.ts', 'b.ts'], count: 2 });
 * // Outputs: {"success":true,"data":{"files":["a.ts","b.ts"],"count":2}}
 * ```
 */
export function outputJson<T>(data: T): void {
  const result: CliResult<T> = {
    success: true,
    data,
  };
  console.log(JSON.stringify(result));
}

/**
 * Outputs an error as JSON to stderr and exits with the specified code.
 *
 * @param code - Error code (e.g., "VALIDATION_ERROR", "NOT_FOUND")
 * @param message - Human-readable error message
 * @param details - Optional additional error details
 * @param exitCode - Exit code to use (defaults to 1)
 *
 * @example
 * ```ts
 * outputError("INVALID_PATH", "Path does not exist", { path: "/foo" });
 * // Outputs to stderr: {"success":false,"error":{"code":"INVALID_PATH","message":"Path does not exist","details":{"path":"/foo"}}}
 * // Exits with code 1
 * ```
 */
export function outputError(code: string, message: string, details?: unknown, exitCode = 1): never {
  const result: CliError = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined && { details }),
    },
  };
  console.error(JSON.stringify(result));
  process.exit(exitCode);
}

/**
 * Outputs an error from a caught exception.
 * Extracts message from Error objects, stringifies others.
 *
 * @param code - Error code
 * @param error - The caught error/exception
 * @param exitCode - Exit code to use (defaults to 1)
 */
export function outputErrorFromException(code: string, error: unknown, exitCode = 1): never {
  const message = error instanceof Error ? error.message : String(error);
  const details = error instanceof Error && error.cause ? { cause: error.cause } : undefined;
  return outputError(code, message, details, exitCode);
}
