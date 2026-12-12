export function validateSeedTarget(config: {
  databaseUrl?: string;
  nodeEnv?: string;
  allowDemoSeed?: string;
}): string {
  if (config.nodeEnv === "production") throw new Error("The demo seed cannot run in production.");
  if (config.allowDemoSeed !== "true") throw new Error("Set ALLOW_DEMO_SEED=true to run the demo seed.");
  if (!config.databaseUrl) throw new Error("DATABASE_URL is required.");
  let url: URL;
  try {
    url = new URL(config.databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      !["/ballykeel", "/ballykeel_test"].includes(url.pathname) ||
      !url.username || !url.password ||
      url.search || url.hash || config.databaseUrl.includes("?") || config.databaseUrl.includes("#")) {
    throw new Error("The demo seed requires an explicit local Ballykeel database URL without connection options.");
  }
  url.port = url.port || "5432";
  return url.toString();
}
