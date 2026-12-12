import { describe, expect, it } from "vitest";
import { escapeSearchPattern, validateSearchParameters } from "@/lib/search/validation";

describe("search parameter validation", () => {
  it.each([
    [{ q: " brk-1042 " }, { q: "brk-1042", page: 1 }],
    [{ q: "Ford Focus", page: "3" }, { q: "Ford Focus", page: 3 }],
    [{}, { q: "", page: 1 }],
    [{ q: "  " }, { q: "", page: 1 }],
  ])("accepts and normalizes parameters", (input, expected) => {
    expect(validateSearchParameters(input)).toEqual({ data: expected });
  });

  it.each([
    { q: "a" }, { q: "a".repeat(101) }, { q: ["brake", "filter"] },
    { page: ["1", "2"] }, { page: "0" }, { page: "-1" }, { page: "1.5" },
    { page: "1e2" }, { page: "50002" }, { page: "9999999999999999999999" },
  ])("rejects invalid parameters", (input) => {
    expect(validateSearchParameters(input)).toHaveProperty("error");
  });

  it("escapes literal SQL pattern characters without changing other punctuation", () => {
    expect(escapeSearchPattern("O'Brien 10%_\\")).toBe("O'Brien 10\\%\\_\\\\");
  });
});
