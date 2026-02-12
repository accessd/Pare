import { describe, it, expect } from "vitest";
import { z } from "zod";
import { parseCliArgs } from "../src/cli-parser.js";

describe("parseCliArgs", () => {
  describe("key=value format", () => {
    it("parses simple key=value arguments", () => {
      const schema = z.object({
        path: z.string(),
        count: z.number(),
      });

      const result = parseCliArgs(["path=/foo/bar", "count=5"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.path).toBe("/foo/bar");
        expect(result.args.count).toBe(5);
      }
    });

    it("parses --key=value format", () => {
      const schema = z.object({
        file: z.string(),
      });

      const result = parseCliArgs(["--file=test.ts"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.file).toBe("test.ts");
      }
    });

    it("handles values with = signs", () => {
      const schema = z.object({
        query: z.string(),
      });

      const result = parseCliArgs(["query=a=b=c"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.query).toBe("a=b=c");
      }
    });
  });

  describe("boolean flags", () => {
    it("parses --flag as true", () => {
      const schema = z.object({
        verbose: z.boolean(),
      });

      const result = parseCliArgs(["--verbose"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.verbose).toBe(true);
      }
    });

    it("parses --no-flag as false", () => {
      const schema = z.object({
        color: z.boolean(),
      });

      const result = parseCliArgs(["--no-color"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.color).toBe(false);
      }
    });

    it("parses value=true and value=false strings", () => {
      const schema = z.object({
        enabled: z.boolean(),
        disabled: z.boolean(),
      });

      const result = parseCliArgs(["enabled=true", "disabled=false"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.enabled).toBe(true);
        expect(result.args.disabled).toBe(false);
      }
    });
  });

  describe("--key value format", () => {
    it("parses --key followed by value", () => {
      const schema = z.object({
        name: z.string(),
      });

      const result = parseCliArgs(["--name", "myproject"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.name).toBe("myproject");
      }
    });

    it("treats flag as boolean when next arg starts with -", () => {
      const schema = z.object({
        verbose: z.boolean(),
        debug: z.boolean(),
      });

      const result = parseCliArgs(["--verbose", "--debug"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.verbose).toBe(true);
        expect(result.args.debug).toBe(true);
      }
    });
  });

  describe("value parsing", () => {
    it("parses numbers", () => {
      const schema = z.object({
        count: z.number(),
        ratio: z.number(),
      });

      const result = parseCliArgs(["count=42", "ratio=3.14"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.count).toBe(42);
        expect(result.args.ratio).toBe(3.14);
      }
    });

    it("parses JSON arrays", () => {
      const schema = z.object({
        files: z.array(z.string()),
      });

      const result = parseCliArgs(['files=["a.ts","b.ts"]'], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.files).toEqual(["a.ts", "b.ts"]);
      }
    });

    it("parses JSON objects", () => {
      const schema = z.object({
        config: z.object({ key: z.string() }),
      });

      const result = parseCliArgs(['config={"key":"value"}'], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.config).toEqual({ key: "value" });
      }
    });

    it("keeps invalid JSON as string", () => {
      const schema = z.object({
        text: z.string(),
      });

      const result = parseCliArgs(["text=[not json"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.text).toBe("[not json");
      }
    });
  });

  describe("positional arguments", () => {
    it("collects positional arguments", () => {
      const schema = z.object({
        _positional: z.array(z.string()),
      });

      const result = parseCliArgs(["file1.ts", "file2.ts"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args._positional).toEqual(["file1.ts", "file2.ts"]);
      }
    });
  });

  describe("defaults", () => {
    it("applies Zod defaults for missing fields", () => {
      const schema = z.object({
        required: z.string(),
        optional: z.boolean().default(false),
      });

      const result = parseCliArgs(["required=test"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.required).toBe("test");
        expect(result.args.optional).toBe(false);
      }
    });
  });

  describe("validation errors", () => {
    it("returns errors for missing required fields", () => {
      const schema = z.object({
        required: z.string(),
      });

      const result = parseCliArgs([], schema);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors[0]).toContain("required");
      }
    });

    it("returns errors for invalid types", () => {
      const schema = z.object({
        count: z.number(),
      });

      const result = parseCliArgs(["count=notanumber"], schema);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBeGreaterThan(0);
      }
    });

    it("returns multiple errors", () => {
      const schema = z.object({
        name: z.string().min(3),
        count: z.number().positive(),
      });

      const result = parseCliArgs(["name=ab", "count=-5"], schema);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBe(2);
      }
    });
  });

  describe("complex schemas", () => {
    it("works with nested optional fields", () => {
      const schema = z.object({
        path: z.string(),
        options: z
          .object({
            recursive: z.boolean(),
          })
          .optional(),
      });

      const result = parseCliArgs(["path=/src"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.path).toBe("/src");
        expect(result.args.options).toBeUndefined();
      }
    });

    it("works with union types", () => {
      const schema = z.object({
        format: z.enum(["json", "text"]),
      });

      const result = parseCliArgs(["format=json"], schema);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.args.format).toBe("json");
      }
    });
  });
});
