import { validateIntegrationDatabase } from "./database-safety";

const target = validateIntegrationDatabase({
  testUrl: process.env.TEST_DATABASE_URL,
  developmentUrl: process.env.DATABASE_URL,
  nodeEnv: process.env.NODE_ENV,
});

process.env.DATABASE_URL = target.url;
