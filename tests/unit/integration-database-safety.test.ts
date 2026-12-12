import { describe, expect, it } from "vitest";
import { validateIntegrationDatabase } from "../integration/database-safety";

const developmentUrl = "postgresql://dev:dev@localhost:5432/ballykeel";
const testUrl = "postgresql://test:test@127.0.0.1:5433/ballykeel_test";
const valid = { developmentUrl, testUrl, nodeEnv: "test" };

describe("integration database safety", () => {
  it("returns an explicit validated connection URL", () => {
    expect(validateIntegrationDatabase(valid)).toMatchObject({
      database: "ballykeel_test",
      username: "test",
      url: testUrl,
    });
  });

  it.each([
    { ...valid, testUrl: undefined },
    { ...valid, developmentUrl: undefined },
    { ...valid, nodeEnv: "production" },
    { ...valid, testUrl: "invalid" },
    { ...valid, testUrl: "http://test:test@localhost/ballykeel_test" },
    { ...valid, testUrl: "postgresql://test:test@remote.example/ballykeel_test" },
    { ...valid, testUrl: "postgresql://test:test@localhost/ballykeel" },
    { ...valid, testUrl: "postgresql://test:test@localhost/ballykeel%5ftest" },
    { ...valid, testUrl: "postgresql://test:test@localhost/ballykeel_test?host=remote" },
    { ...valid, testUrl: "postgresql://test:test@localhost,remote/ballykeel_test" },
    { ...valid, testUrl: "postgresql://test:test@localhost/ballykeel_test?port=5432" },
    { ...valid, developmentUrl: "postgresql://dev:dev@localhost/ballykeel?host=remote" },
    { ...valid, testUrl: "postgresql://test:test@localhost/ballykeel_test#fragment" },
    { ...valid, testUrl: "postgresql://test@localhost/ballykeel_test" },
    { ...valid, testUrl: "postgresql://dev:other@localhost:5433/ballykeel_test" },
  ])("rejects unsafe configuration %#", (config) => {
    expect(() => validateIntegrationDatabase(config)).toThrow();
  });

  it.each([
    ["localhost", "127.0.0.1"],
    ["localhost", "[::1]"],
    ["127.0.0.1", "[::1]"],
  ])("rejects identical databases across local aliases %s and %s", (hostA, hostB) => {
    expect(() => validateIntegrationDatabase({
      developmentUrl: `postgresql://dev:dev@${hostA}/ballykeel_test`,
      testUrl: `postgresql://test:test@${hostB}:5432/ballykeel_test`,
      nodeEnv: "test",
    })).toThrow("must differ");
  });
});
