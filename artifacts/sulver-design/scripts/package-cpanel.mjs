import { spawnSync } from "node:child_process";
import { cp, copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const artifactDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workspaceDir = resolve(artifactDir, "../..");
const buildDir = join(workspaceDir, "generated-artifacts", "sulverdesign-cpanel-site");
const templateDir = join(artifactDir, "cpanel-package");
const apiDir = join(artifactDir, "cpanel-api");
const archivePath = join(workspaceDir, "sulverdesign-cpanel.zip");
const stageDir = await mkdtemp(join(tmpdir(), "sulverdesign-cpanel-"));

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8", stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
}

async function collectFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectFiles(entryPath)));
    else files.push(entryPath);
  }
  return files;
}

try {
  if (!(await stat(join(buildDir, "index.html")).catch(() => null))) {
    throw new Error("Static cPanel build is missing. Run `pnpm run build:cpanel` first.");
  }

  const siteDir = join(stageDir, "site");
  const privateApiDir = join(stageDir, "private", "sulver-api");
  await mkdir(privateApiDir, { recursive: true });
  await cp(buildDir, siteDir, { recursive: true });
  await copyFile(join(templateDir, "site", ".htaccess"), join(siteDir, ".htaccess"));
  await copyFile(join(apiDir, "public", "index.php"), join(siteDir, "api.php"));
  await copyFile(join(templateDir, "private", ".htaccess"), join(stageDir, "private", ".htaccess"));
  await cp(join(apiDir, "src"), join(privateApiDir, "src"), { recursive: true });
  await cp(join(apiDir, "database"), join(privateApiDir, "database"), { recursive: true });
  await copyFile(
    join(apiDir, "private", "config.example.php"),
    join(privateApiDir, "config.example.php"),
  );
  await copyFile(
    join(templateDir, "private", "sulver-api", ".htaccess"),
    join(privateApiDir, ".htaccess"),
  );
  await copyFile(join(templateDir, "INSTALL.md"), join(stageDir, "INSTALL.md"));

  const stagedFiles = await collectFiles(stageDir);
  for (const filePath of stagedFiles) {
    if (filePath.endsWith(".php")) run("php", ["-l", filePath], stageDir);
  }

  const html = await readFile(join(siteDir, "index.html"), "utf8");
  if (html.includes("/src/main.tsx") || !html.includes("/assets/")) {
    throw new Error("The cPanel site is not a compiled static build.");
  }

  const forbiddenMarkers = [
    "SUPABASE_SERVICE_ROLE_KEY",
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "REPLIT_DB_URL",
    "REPLIT_DOMAINS",
    ".replit.dev",
    "@supabase/",
    "supabase.co",
  ];
  for (const filePath of stagedFiles) {
    if (/\.(?:html|js|css|json|md|php|sql|txt|htaccess)$/.test(filePath)) {
      const contents = await readFile(filePath, "utf8");
      const marker = forbiddenMarkers.find((value) => contents.includes(value));
      if (marker) throw new Error(`Unexpected environment marker in package file: ${marker}`);
    }
  }
  const clientBundles = await Promise.all(
    stagedFiles
      .filter((filePath) => filePath.endsWith(".js"))
      .map((filePath) => readFile(filePath, "utf8")),
  );
  if (
    !clientBundles.some(
      (contents) => contents.includes("VITE_SULVER_API_MODE") && contents.includes("php"),
    )
  ) {
    throw new Error("The static frontend was not built with the PHP API mode enabled.");
  }

  const requiredFiles = [
    "site/index.html",
    "site/.htaccess",
    "site/api.php",
    "site/robots.txt",
    "private/.htaccess",
    "private/sulver-api/.htaccess",
    "private/sulver-api/config.example.php",
    "private/sulver-api/database/schema.sql",
    "private/sulver-api/database/migrations/001_admin_panel.sql",
    "private/sulver-api/src/Api.php",
    "INSTALL.md",
  ];
  for (const requiredFile of requiredFiles) {
    if (!stagedFiles.some((filePath) => filePath === join(stageDir, requiredFile))) {
      throw new Error(`Required package file is missing: ${requiredFile}`);
    }
  }

  const forbiddenPath = /(^|\/)(?:node_modules|\.git)(?:\/|$)|(^|\/)\.env(?:\.|$)/;
  for (const filePath of stagedFiles) {
    const relativePath = filePath.slice(stageDir.length + 1);
    if (forbiddenPath.test(relativePath)) {
      throw new Error(`Forbidden file in package: ${relativePath}`);
    }
  }
  if (stagedFiles.some((filePath) => filePath.endsWith("/config.php"))) {
    throw new Error("A private config.php must never be included in the ZIP.");
  }

  await rm(archivePath, { force: true });
  run("zip", ["-X", "-r", archivePath, "site", "private", "INSTALL.md"], stageDir);
  run("unzip", ["-t", archivePath], stageDir);

  const listing = spawnSync("unzip", ["-Z1", archivePath], {
    cwd: stageDir,
    encoding: "utf8",
  });
  if (listing.error) throw listing.error;
  if (listing.status !== 0) throw new Error("Could not inspect the generated ZIP.");
  for (const requiredFile of requiredFiles) {
    if (!listing.stdout.split(/\r?\n/).includes(requiredFile)) {
      throw new Error(`Generated ZIP does not contain ${requiredFile}.`);
    }
  }

  const archiveStat = await stat(archivePath);
  console.log(`Created ${archivePath} (${archiveStat.size} bytes).`);
} catch (error) {
  await rm(archivePath, { force: true });
  throw error;
} finally {
  await rm(stageDir, { recursive: true, force: true });
}
