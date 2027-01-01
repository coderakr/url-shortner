import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://postgres:postgrespassword@localhost:5432/url_shortener",
      JWT_ACCESS_SECRET: "test-secret-key-that-is-at-least-32-characters-long",
      IP_HASH_SALT: "test-ip-hash-salt-value-1234",
      BASE_URL: "http://localhost:4000",
      CORS_ORIGINS: "http://localhost:5173",
      BCRYPT_SALT_ROUNDS: "4",
    },
  },
});
