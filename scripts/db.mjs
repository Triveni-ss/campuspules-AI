import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

// Local-only PostgreSQL for development. Production uses a managed DATABASE_URL.
const databaseDir = ".pgdata";
const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: 55432,
  persistent: true,
  autoRehydrateSymlinks: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: (message) => {
    if (/ready to accept connections|shut down/.test(message)) console.log(message);
  },
});

// initdb must only run once per data directory. It fails when .pgdata already
// contains an initialized cluster, so keep existing data and just start it.
if (!existsSync(`${databaseDir}/PG_VERSION`)) {
  await pg.initialise();
}
await pg.start();

try {
  await pg.createDatabase("campuspulse");
  console.log("Created database campuspulse");
} catch {
  console.log("Database campuspulse already exists");
}

console.log("PostgreSQL ready on postgresql://postgres:postgres@localhost:55432/campuspulse");
console.log("Press Ctrl+C to stop.");

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await pg.stop().catch(() => {});
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

// Keep the process (and the server) alive.
await new Promise(() => {});
