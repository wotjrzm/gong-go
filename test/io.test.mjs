import assert from "node:assert/strict";
import path from "node:path";
import { rm, writeFile, mkdir } from "node:fs/promises";
import { readText, readJSON, writeJSON } from "../src/io.mjs";
import { RUN_DIR } from "../src/paths.mjs";

const base = path.join(RUN_DIR, "test-io");
const fresh = async () => {
  await rm(base, { recursive: true, force: true });
  await mkdir(base, { recursive: true });
};

export const tests = {
  "readText: 없는 파일은 null": async () => {
    await fresh();
    assert.equal(await readText(path.join(base, "nope.txt")), null);
  },
  "readJSON: 없는 파일은 fallback": async () => {
    await fresh();
    assert.deepEqual(await readJSON(path.join(base, "nope.json"), { x: 1 }), { x: 1 });
  },
  "readJSON: BOM 붙은 파일도 읽음": async () => {
    await fresh();
    const p = path.join(base, "bom.json");
    await writeFile(p, '﻿{"a":1}', "utf8");
    assert.deepEqual(await readJSON(p, {}), { a: 1 });
  },
  "writeJSON: 부모 폴더를 만들고 한글이 왕복됨": async () => {
    await fresh();
    const p = path.join(base, "깊은", "폴더", "x.json");
    await writeJSON(p, { 회사: "토스" });
    assert.deepEqual(await readJSON(p, null), { 회사: "토스" });
  },
};
