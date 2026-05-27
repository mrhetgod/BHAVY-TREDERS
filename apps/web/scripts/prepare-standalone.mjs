import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const standaloneRoot = resolve(appRoot, ".next", "standalone");
const externalCatalogBaseUrl = process.env.NEXT_PUBLIC_CATALOG_ASSET_BASE_URL?.trim();

function copyRuntimeAssets(source, target) {
  if (!existsSync(source) || !existsSync(standaloneRoot)) {
    return;
  }

  rmSync(target, { recursive: true, force: true });
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target, {
    recursive: true,
    filter: (sourcePath) => {
      if (!externalCatalogBaseUrl) {
        return true;
      }

      const parts = relative(source, sourcePath).split(sep);
      return !(parts[0] === "catalogs" && extname(sourcePath).toLowerCase() === ".pdf");
    }
  });
}

copyRuntimeAssets(resolve(appRoot, "public"), resolve(standaloneRoot, "public"));
copyRuntimeAssets(
  resolve(appRoot, ".next", "static"),
  resolve(standaloneRoot, ".next", "static"),
);
