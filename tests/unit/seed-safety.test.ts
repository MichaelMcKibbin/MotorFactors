import { describe, expect, it } from "vitest";
import { validateSeedTarget } from "@/db/seed-safety";

const valid = {
  databaseUrl: "postgresql://demo:password@localhost/ballykeel",
  allowDemoSeed: "true",
  nodeEnv: "development",
};

describe("demo seed safety", () => {
  it("accepts an explicitly opted-in local target", () => {
    expect(new URL(validateSeedTarget(valid)).port).toBe("5432");
  });
  it.each([
    { ...valid, allowDemoSeed: undefined },
    { ...valid, allowDemoSeed: "false" },
    { ...valid, nodeEnv: "production" },
    { ...valid, databaseUrl: undefined },
    { ...valid, databaseUrl: "not-a-url" },
    { ...valid, databaseUrl: "postgresql://demo:password@remote/ballykeel" },
    { ...valid, databaseUrl: "postgresql://demo:password@localhost/other" },
    { ...valid, databaseUrl: "postgresql://demo:password@localhost/ballykeel?host=remote" },
    { ...valid, databaseUrl: "postgresql://demo@localhost/ballykeel" },
  ])("rejects unsafe seed configuration %#", (config) => {
    expect(() => validateSeedTarget(config)).toThrow();
  });
});
