import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "node_modules/cesium/Build/Cesium");
const target = resolve(root, "public/cesium");
if (!existsSync(source)) throw new Error("Cesium assets are missing. Run npm install first.");
mkdirSync(target, { recursive: true });
for (const directory of ["Assets", "ThirdParty", "Workers", "Widgets"]) {
  cpSync(resolve(source, directory), resolve(target, directory), { recursive: true });
}
