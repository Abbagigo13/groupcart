import fs from "node:fs";
import path from "node:path";

// Pi domain ownership verification expects the validation key as plain text at
// /validation-key.txt. Keep the key in the deployment environment instead of
// committing it, and write the file during the build when PI_VALIDATION_KEY is set.
const key = (process.env.PI_VALIDATION_KEY ?? "").trim();
if (!key) {
  console.log("[validation-key] PI_VALIDATION_KEY is not set; skipping validation-key.txt");
  process.exit(0);
}

if (!/^[A-Za-z0-9._-]+$/.test(key)) {
  console.error("[validation-key] PI_VALIDATION_KEY contains unexpected characters");
  process.exit(1);
}

const outPath = path.resolve(import.meta.dirname, "..", "client", "public", "validation-key.txt");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, key, "utf8");
console.log("[validation-key] wrote validation-key.txt for this build");
