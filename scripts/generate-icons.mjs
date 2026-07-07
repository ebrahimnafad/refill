import sharp from "sharp";
import { readFileSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

const svg = readFileSync(resolve(outDir, "icon.svg"), "utf-8");

const sizes = [192, 512];
for (const size of sizes) {
  await sharp(Buffer.from(svg.replace('width="512"', `width="${size}"`).replace('height="512"', `height="${size}"`)))
    .resize(size, size)
    .png()
    .toFile(resolve(outDir, `icon-${size}x${size}.png`));
  console.log(`Generated ${size}x${size} PNG`);
  await sharp(Buffer.from(svg.replace('width="512"', `width="${size}"`).replace('height="512"', `height="${size}"`)))
    .resize(size, size)
    .png()
    .toFile(resolve(outDir, `icon-maskable-${size}x${size}.png`));
  console.log(`Generated maskable ${size}x${size} PNG`);
}
