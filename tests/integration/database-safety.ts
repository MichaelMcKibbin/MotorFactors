interface DatabaseTarget {
  url: URL;
  database: string;
  port: string;
  username: string;
}

function parseTarget(value: string | undefined, label: string): DatabaseTarget {
  if (!value) throw new Error(`${label} is required.`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid PostgreSQL URL.`);
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error(`${label} must use a PostgreSQL protocol.`);
  }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new Error(`${label} must use a permitted local host.`);
  }
  if (url.search || url.hash || value.includes("?") || value.includes("#")) {
    throw new Error(`${label} must not contain connection options or fragments.`);
  }
  const database = url.pathname.slice(1);
  if (!/^[a-zA-Z0-9_]+$/.test(database)) {
    throw new Error(`${label} must contain an unambiguous database name.`);
  }
  if (!url.username || !url.password) {
    throw new Error(`${label} must explicitly specify a username and password.`);
  }
  let username: string;
  try {
    username = decodeURIComponent(url.username);
    decodeURIComponent(url.password);
  } catch {
    throw new Error(`${label} contains invalid credential encoding.`);
  }
  const port = url.port || "5432";
  url.port = port;
  return { url, database, port, username };
}

export function validateIntegrationDatabase(config: {
  testUrl?: string;
  developmentUrl?: string;
  nodeEnv?: string;
}): { url: string; database: string; username: string } {
  if (config.nodeEnv === "production") {
    throw new Error("Integration tests cannot run in production.");
  }
  const test = parseTarget(config.testUrl, "TEST_DATABASE_URL");
  const development = parseTarget(config.developmentUrl, "DATABASE_URL");
  if (test.database !== "ballykeel_test") {
    throw new Error("Integration tests require the dedicated ballykeel_test database.");
  }
  if (test.database === development.database && test.port === development.port) {
    throw new Error("The integration database must differ from the application database.");
  }
  if (test.username === development.username) {
    throw new Error("The integration database must use a separate test username.");
  }
  return { url: test.url.toString(), database: test.database, username: test.username };
}
