// 자체 테스트 실행기. node:test는 ego 런타임에서 리포터가 깨져서 쓰지 않는다.
// 테스트 파일 규약: export const tests = { "이름": async () => {...} }
import { readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const files = (await readdir(dir)).filter((f) => f.endsWith(".test.mjs")).sort();

let passed = 0;
let failed = 0;
for (const file of files) {
  let mod;
  try {
    mod = await import(pathToFileURL(path.join(dir, file)).href);
  } catch (err) {
    failed++;
    console.log(`✗ ${file} › (불러오기 실패) ${err?.message ?? err}`);
    continue;
  }
  for (const [name, fn] of Object.entries(mod.tests ?? {})) {
    try {
      await fn();
      passed++;
      console.log(`✓ ${file} › ${name}`);
    } catch (err) {
      failed++;
      console.log(`✗ ${file} › ${name}\n    ${String(err?.message ?? err).split("\n").join("\n    ")}`);
    }
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
