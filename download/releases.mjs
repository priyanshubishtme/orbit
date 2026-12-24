// Build-time access only. No client-side DB connection or usage collection.
import { neon } from "@neondatabase/serverless";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const repo = "https://github.com/priyanshubishtme/orbit";
export const defaults = {
  version: "1.0.0",
  url: repo + "/archive/refs/heads/main.zip",
};

export function validateRelease(row) {
  if (!row || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(row.version))
    throw Error("Missing or invalid Windows release");
  if (
    ![
      defaults.url,
      repo + "/archive/refs/tags/v" + row.version + ".zip",
    ].includes(row.url)
  )
    throw Error("Use the official Orbit source ZIP on GitHub");
  return { version: row.version, url: row.url };
}

async function run() {
  const connection = process.env.ORBIT_RELEASE_DATABASE_URL;
  if (!connection) throw Error("Missing release connection");
  const sql = neon(connection);
  if (process.argv.includes("--init")) {
    await sql.transaction([
      sql`CREATE TABLE IF NOT EXISTS orbit_downloads (
        platform text primary key,
        version text not null,
        url text not null,
        updated_at timestamptz not null default now()
      )`,
      sql`INSERT INTO orbit_downloads (platform,version,url)
          VALUES ('windows-x64',${defaults.version},${defaults.url})
          ON CONFLICT (platform) DO NOTHING`,
    ]);
  }
  const rows =
    await sql`SELECT version,url FROM orbit_downloads WHERE platform='windows-x64'`;
  const release = validateRelease(rows[0]);
  await mkdir("cache", { recursive: true });
  await writeFile("cache/public-release.json", JSON.stringify(release) + "\n");
  console.log("Release verified for Windows x64", release.version, release.url);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    await run();
  } catch (error) {
    // Never echo a driver error that could include a connection string.
    console.error(
      "Orbit release query failed. Check credentials, schema and official ZIP URL.",
      error.name,
    );
    process.exitCode = 1;
  }
}
