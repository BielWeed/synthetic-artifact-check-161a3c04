// Standalone synthetic fixture. No application code, credentials or customer data.
import assert from "node:assert/strict";
import { createCipheriv, createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const { RUNNER_TEMP, GITHUB_SHA, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT } = process.env;
assert(path.isAbsolute(RUNNER_TEMP));
assert(/^[0-9a-f]{40}$/.test(GITHUB_SHA));
assert(/^[1-9][0-9]{0,14}$/.test(GITHUB_RUN_ID));
assert.equal(GITHUB_RUN_ATTEMPT, "1");
const runId = Number(GITHUB_RUN_ID);

const root = path.join(RUNNER_TEMP, "synthetic-transport");
const index = path.join(root, "indice");
const folders = ["logs-001", "logs-002"].map((n) => path.join(root, n));
mkdirSync(root);
mkdirSync(index);
for (const folder of folders) mkdirSync(path.join(folder, "logs"), { recursive: true });

const files = new Map();
const put = (directory, name, data) => {
  const bytes = Buffer.from(data);
  writeFileSync(path.join(directory, name), bytes, { flag: "wx" });
  files.set(name, { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length });
};

put(index, "diario.json", '{"lojasFicticias":300}');
put(index, "livro.json", '{"finalidade":"apenas transporte"}');
const names = Array.from({ length: 1200 }, (_, i) => `${i + 1}.log`).sort();
const zeros = Buffer.alloc(240 * 1024);
for (const [i, name] of names.entries()) {
  const iv = Buffer.alloc(16);
  iv.writeUInt32LE(Number.parseInt(name, 10));
  const data = createCipheriv("aes-128-ctr", Buffer.alloc(16), iv).update(zeros).toString("base64");
  put(folders[i < 768 ? 0 : 1], `logs/${name}`, data);
}

const manifest = {
  versao: 1,
  sha: GITHUB_SHA,
  runId,
  attempt: 1,
  escritores: [{ runId, attempt: 1, desde: new Date().toISOString() }],
  arquivos: Object.fromEntries(files),
};
writeFileSync(path.join(index, "manifesto.json"), `${JSON.stringify(manifest, null, 2)}\n`, { flag: "wx" });
console.log(`Generated ${names.length} synthetic logs.`);
