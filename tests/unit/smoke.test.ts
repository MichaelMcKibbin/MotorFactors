import { describe, expect, it } from "vitest";

describe("test infrastructure", () => {
  it("runs a unit test without a database connection", () => {
    expect(2 + 2).toBe(4);
  });
});
