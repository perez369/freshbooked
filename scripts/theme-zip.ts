import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { isThemePackageImageFilename } from "../src/lib/shop-media";

const themeName = process.argv[2]?.trim();
if (!themeName) {
  console.error("Usage: npm run theme:zip -- <theme-folder-name>");
  console.error("Example: npm run theme:zip -- mcircle");
  process.exit(1);
}

const themeDir = path.join(process.cwd(), "themes", themeName);
const themeJson = path.join(themeDir, "theme.json");
if (!fs.existsSync(themeJson)) {
  console.error(`Missing ${themeJson}`);
  process.exit(1);
}

async function main() {
  const zip = new JSZip();

  zip.file("theme.json", fs.readFileSync(themeJson, "utf8"));

  const layoutPath = path.join(themeDir, "layout.json");
  if (fs.existsSync(layoutPath)) {
    zip.file("layout.json", fs.readFileSync(layoutPath, "utf8"));
  }

  const sectionsDir = path.join(themeDir, "sections");
  if (fs.existsSync(sectionsDir)) {
    const sections = zip.folder("sections");
    if (sections) {
      for (const file of fs.readdirSync(sectionsDir)) {
        if (!/\.liquid$/i.test(file)) continue;
        sections.file(file, fs.readFileSync(path.join(sectionsDir, file), "utf8"));
      }
    }
  }

  const schemasDir = path.join(themeDir, "schemas");
  if (fs.existsSync(schemasDir)) {
    const schemas = zip.folder("schemas");
    if (schemas) {
      for (const file of fs.readdirSync(schemasDir)) {
        if (!/\.schema$/i.test(file)) continue;
        schemas.file(file, fs.readFileSync(path.join(schemasDir, file), "utf8"));
      }
    }
  }

  const assetsDir = path.join(themeDir, "assets");
  if (fs.existsSync(assetsDir)) {
    const assets = zip.folder("assets");
    if (assets) {
      for (const file of fs.readdirSync(assetsDir)) {
        const fullPath = path.join(assetsDir, file);
        if (!fs.statSync(fullPath).isFile()) continue;
        if (isThemePackageImageFilename(file)) {
          assets.file(file, fs.readFileSync(fullPath));
        }
      }
    }
  }

  const stylesDir = path.join(themeDir, "styles");
  if (fs.existsSync(stylesDir)) {
    const styles = zip.folder("styles");
    if (styles) {
      for (const file of fs.readdirSync(stylesDir)) {
        const fullPath = path.join(stylesDir, file);
        if (!fs.statSync(fullPath).isFile()) continue;
        if (!/\.css$/i.test(file)) continue;
        styles.file(file, fs.readFileSync(fullPath, "utf8"));
      }
    }
  }

  const outPath = path.join(process.cwd(), "themes", `${themeName}.zip`);
  const bytes = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  fs.writeFileSync(outPath, bytes);
  console.log(`Wrote ${outPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
