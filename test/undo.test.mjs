import assert from "node:assert/strict";
import path from "node:path";
import { rm } from "node:fs/promises";
import { writeJSON, readJSON } from "../src/io.mjs";
import { RUN_DIR } from "../src/paths.mjs";
import { runUndo } from "../src/undo.mjs";

const recordPath = path.join(RUN_DIR, "test-undo", "기록.json");

export const tests = {
  "runUndo: 되돌리고 저장, 결과 목록 반환": async () => {
    await rm(path.dirname(recordPath), { recursive: true, force: true });
    await writeJSON(recordPath, {
      version: 1,
      items: { "wanted-1": { status: "포기", title: "데이터 엔지니어", company: "토스", url: "u", firstSeen: "x", updated: "x", marks: ["f:포기"] } },
    });
    const out = await runUndo(recordPath, "토스", "2026-12-11");
    assert.deepEqual(out, [{ id: "wanted-1", title: "데이터 엔지니어", company: "토스" }]);
    assert.equal((await readJSON(recordPath, null)).items["wanted-1"].status, "seen");
  },
  "runUndo: 대상 없으면 빈 목록, 기록 파일 없어도 동작": async () => {
    await rm(path.dirname(recordPath), { recursive: true, force: true });
    assert.deepEqual(await runUndo(recordPath, "없는회사", "2026-12-11"), []);
  },
};
