const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is required for integration tests.");
}

if (process.env.NODE_ENV === "production") {
  throw new Error("Integration tests cannot run with NODE_ENV=production.");
}

let testDatabase: URL;

try {
  testDatabase = new URL(testDatabaseUrl);
} catch {
  throw new Error("TEST_DATABASE_URL must be a valid PostgreSQL URL.");
}

if (testDatabase.protocol !== "postgres:" && testDatabase.protocol !== "postgresql:") {
  throw new Error("TEST_DATABASE_URL must use the postgres or postgresql protocol.");
}

if (!["localhost", "127.0.0.1", "[::1]"].includes(testDatabase.hostname)) {
  throw new Error("Integration tests must connect to a local test database.");
}

if (!testDatabase.pathname.slice(1).endsWith("_test")) {
  throw new Error("Integration tests require a database name ending in _test.");
}

const developmentDatabaseUrl = process.env.DATABASE_URL;

if (developmentDatabaseUrl) {
  const developmentDatabase = new URL(developmentDatabaseUrl);
  if (
    developmentDatabase.hostname === testDatabase.hostname &&
    developmentDatabase.port === testDatabase.port &&
    developmentDatabase.pathname === testDatabase.pathname
  ) {
    throw new Error("TEST_DATABASE_URL must not point to the configured application database.");
  }
}

process.env.DATABASE_URL = testDatabaseUrl;
