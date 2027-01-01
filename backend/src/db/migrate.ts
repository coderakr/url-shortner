import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, closeDatabase } from "./index.js";
import { logger } from "../config/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, "../../drizzle");

async function runMigrations() {
  logger.info({ migrationsFolder }, "Running database migrations...");
  await migrate(db, { migrationsFolder });
  logger.info("Database migrations completed successfully.");
}

runMigrations()
  .catch((err) => {
    logger.fatal({ err }, "Database migration failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
