#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const env = {
  ...loadEnvFile(path.join(root, ".env")),
  ...loadEnvFile(path.join(root, ".env.production")),
  ...process.env
};

const failures = [];
const warnings = [];

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  return Object.fromEntries(
    fs
      .readFileSync(filePath, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        const key = line.slice(0, index).trim();
        const value = line.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
        return [key, value];
      })
  );
}

function value(key) {
  return String(env[key] ?? "").trim();
}

function isMissing(key) {
  const current = value(key);
  return (
    !current ||
    /^(replace|change-me|your-|example|todo|xxxx|dummy)/i.test(current) ||
    current.includes("replace-with") ||
    current.includes("localhost")
  );
}

function pass(message) {
  console.log(`PASS: ${message}`);
}

function fail(message) {
  failures.push(message);
  console.log(`FAIL: ${message}`);
}

function warn(message) {
  warnings.push(message);
  console.log(`WARN: ${message}`);
}

function requirePresent(key, label = key) {
  if (isMissing(key)) {
    fail(`${label} missing or still using a placeholder`);
  } else {
    pass(`${label} is configured`);
  }
}

console.log("Production auth risk check\n");

const nodeEnv = value("NODE_ENV") || "development";
if (nodeEnv !== "production") {
  warn(`NODE_ENV is "${nodeEnv}". This check is intended for production/staging production-like env.`);
} else {
  pass("NODE_ENV is production");
}

requirePresent("DATABASE_URL", "DATABASE_URL");
if (value("DATABASE_URL") && !/^postgres(ql)?:\/\//i.test(value("DATABASE_URL"))) {
  fail("DATABASE_URL is not a PostgreSQL connection string");
} else if (value("DATABASE_URL") && !value("DATABASE_URL").includes("supabase.co")) {
  warn("DATABASE_URL does not look like a Supabase-hosted URL");
}

requirePresent("JWT_ACCESS_SECRET", "JWT_ACCESS_SECRET");
requirePresent("JWT_REFRESH_SECRET", "JWT_REFRESH_SECRET");
if (value("JWT_ACCESS_SECRET") && value("JWT_ACCESS_SECRET") === value("JWT_REFRESH_SECRET")) {
  fail("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
}

requirePresent("APP_ORIGIN", "APP_ORIGIN");
requirePresent("CORS_ORIGINS", "CORS_ORIGINS");
requirePresent("API_INTERNAL_URL", "API_INTERNAL_URL");
requirePresent("NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SITE_URL");
requirePresent("NEXT_PUBLIC_API_URL", "NEXT_PUBLIC_API_URL");
requirePresent("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY");
requirePresent("TURNSTILE_SECRET_KEY", "TURNSTILE_SECRET_KEY");

if (value("PUBLIC_FORM_PROTECTION_REQUIRED").toLowerCase() !== "true") {
  fail("PUBLIC_FORM_PROTECTION_REQUIRED must be true for production");
} else {
  pass("PUBLIC_FORM_PROTECTION_REQUIRED is true");
}

if (value("AUTH_COOKIE_SECURE").toLowerCase() !== "true") {
  fail("AUTH_COOKIE_SECURE must be true for production");
} else {
  pass("AUTH_COOKIE_SECURE is true");
}

if (
  value("NEXT_PUBLIC_TURNSTILE_SITE_KEY") &&
  value("TURNSTILE_SECRET_KEY") &&
  value("NEXT_PUBLIC_TURNSTILE_SITE_KEY") === value("TURNSTILE_SECRET_KEY")
) {
  fail("Turnstile site key and secret key must not be the same value");
}

console.log("\nNotes:");
console.log("- AUTH_SECRET is not used by this project; JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are the auth secrets.");
console.log("- Supabase JavaScript anon/service-role keys are not used by this codebase; API uses DATABASE_URL for Supabase PostgreSQL.");
console.log("- Secret values are intentionally not printed.\n");

if (warnings.length > 0) {
  console.log(`${warnings.length} warning(s) found.`);
}

if (failures.length > 0) {
  console.log(`${failures.length} production auth risk(s) found.`);
  process.exitCode = 1;
} else {
  console.log("Production auth risk check passed.");
}
