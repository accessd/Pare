import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { outputJson, outputError, outputErrorFromException } from "../src/cli-output.js";

describe("CLI output utilities", () => {
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let processExitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    processExitSpy = vi.spyOn(process, "exit").mockImplementation(() => {
      throw new Error("process.exit called");
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("outputJson", () => {
    it("outputs success result with data to stdout", () => {
      const data = { files: ["a.ts", "b.ts"], count: 2 };

      outputJson(data);

      expect(consoleLogSpy).toHaveBeenCalledTimes(1);
      const output = JSON.parse(consoleLogSpy.mock.calls[0][0]);
      expect(output).toEqual({
        success: true,
        data: { files: ["a.ts", "b.ts"], count: 2 },
      });
    });

    it("handles primitive data types", () => {
      outputJson("simple string");

      const output = JSON.parse(consoleLogSpy.mock.calls[0][0]);
      expect(output).toEqual({
        success: true,
        data: "simple string",
      });
    });

    it("handles null data", () => {
      outputJson(null);

      const output = JSON.parse(consoleLogSpy.mock.calls[0][0]);
      expect(output).toEqual({
        success: true,
        data: null,
      });
    });

    it("handles array data", () => {
      outputJson([1, 2, 3]);

      const output = JSON.parse(consoleLogSpy.mock.calls[0][0]);
      expect(output).toEqual({
        success: true,
        data: [1, 2, 3],
      });
    });
  });

  describe("outputError", () => {
    it("outputs error to stderr and exits", () => {
      expect(() => {
        outputError("VALIDATION_ERROR", "Invalid input");
      }).toThrow("process.exit called");

      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output).toEqual({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
        },
      });
      expect(processExitSpy).toHaveBeenCalledWith(1);
    });

    it("includes details when provided", () => {
      expect(() => {
        outputError("NOT_FOUND", "File not found", { path: "/foo/bar" });
      }).toThrow("process.exit called");

      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output).toEqual({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "File not found",
          details: { path: "/foo/bar" },
        },
      });
    });

    it("uses custom exit code", () => {
      expect(() => {
        outputError("PERMISSION_DENIED", "Access denied", undefined, 127);
      }).toThrow("process.exit called");

      expect(processExitSpy).toHaveBeenCalledWith(127);
    });

    it("omits details field when undefined", () => {
      expect(() => {
        outputError("ERROR", "Something went wrong", undefined);
      }).toThrow("process.exit called");

      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output.error).not.toHaveProperty("details");
    });
  });

  describe("outputErrorFromException", () => {
    it("extracts message from Error object", () => {
      const error = new Error("Something failed");

      expect(() => {
        outputErrorFromException("RUNTIME_ERROR", error);
      }).toThrow("process.exit called");

      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output.error.message).toBe("Something failed");
    });

    it("stringifies non-Error values", () => {
      expect(() => {
        outputErrorFromException("UNKNOWN_ERROR", "string error");
      }).toThrow("process.exit called");

      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output.error.message).toBe("string error");
    });

    it("stringifies objects", () => {
      expect(() => {
        outputErrorFromException("UNKNOWN_ERROR", { foo: "bar" });
      }).toThrow("process.exit called");

      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output.error.message).toBe("[object Object]");
    });

    it("includes cause in details if present", () => {
      const error = new Error("Outer error", { cause: "Inner cause" });

      expect(() => {
        outputErrorFromException("ERROR", error);
      }).toThrow("process.exit called");

      const output = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(output.error.details).toEqual({ cause: "Inner cause" });
    });

    it("uses custom exit code", () => {
      expect(() => {
        outputErrorFromException("ERROR", new Error("test"), 42);
      }).toThrow("process.exit called");

      expect(processExitSpy).toHaveBeenCalledWith(42);
    });
  });
});
