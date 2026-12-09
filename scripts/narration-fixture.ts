/**
 * Writes the deterministic SYNTHETIC narration fixture package (test tones, made-up timestamps).
 *   npm run narration:fixture            -> fixtures/narration-package/
 * Then `npm run narration:import -- fixtures/narration-package --id fixture-narration --force`
 * (the npm script does both). Never use it as production narration.
 */
import { resolve } from "node:path";
import { buildFixturePackage } from "./lib/fixture";
import { writePackageFiles } from "./lib/packageIO";

const out = resolve(process.argv[2] ?? "fixtures/narration-package");
const { files } = buildFixturePackage();
writePackageFiles(files, [...files.keys()], out);
console.log(`Wrote the synthetic fixture package (${files.size} files) to ${out}`);
