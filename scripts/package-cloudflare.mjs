import { spawnSync } from "node:child_process";
import { readFile, rm, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workspaceDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const archivePath = resolve(workspaceDir, "sulver-cloudflare-pages.zip");
const requiredFiles = [
  "dist/index.html",
  "dist/_redirects",
  "functions/api.ts",
  "functions/api/[[path]].ts",
  "cloudflare/api.ts",
  "wrangler.toml",
  "CLOUDFLARE_DEPLOY.md",
];
const packagePaths = [
  "dist",
  "functions",
  "cloudflare",
  "wrangler.toml",
  "CLOUDFLARE_DEPLOY.md",
];

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: workspaceDir,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} exited with status ${result.status}`);
  }
}

try {
  for (const path of requiredFiles) {
    if (!(await stat(resolve(workspaceDir, path)).catch(() => null))) {
      throw new Error(`Cloudflare package file is missing: ${path}`);
    }
  }

  await rm(archivePath, { force: true });
  run("zip", ["-X", "-r", archivePath, ...packagePaths]);
  run("unzip", ["-t", archivePath]);

  const listing = spawnSync("unzip", ["-Z1", archivePath], {
    cwd: workspaceDir,
    encoding: "utf8",
  });
  if (listing.error) throw listing.error;
  if (listing.status !== 0)
    throw new Error("Could not inspect the generated ZIP.");
  const entries = new Set(listing.stdout.split(/\r?\n/u));
  for (const path of requiredFiles) {
    if (!entries.has(path)) {
      throw new Error(`Generated ZIP is missing ${path}.`);
    }
  }
  if (
    [...entries].some((path) =>
      /(^|\/)(?:\.env(?:\.|$)|\.dev\.vars$|node_modules)(?:\/|$)/u.test(path),
    )
  ) {
    throw new Error(
      "The Cloudflare ZIP contains a private or dependency file.",
    );
  }

  const { size } = await stat(archivePath);
  console.log(`Created sulver-cloudflare-pages.zip (${size} bytes).`);
  const wranglerConfig = await readFile(
    resolve(workspaceDir, "wrangler.toml"),
    "utf8",
  );
  if (wranglerConfig.includes("REPLACE_WITH_YOUR_KV_NAMESPACE_ID")) {
    console.warn(
      "Before deployment, replace the KV namespace ID in wrangler.toml or bind SULVER_KV in the Cloudflare dashboard.",
    );
  }
} catch (caught) {
  await rm(archivePath, { force: true });
  throw caught;
}
