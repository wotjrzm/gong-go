// .\gong-go.ps1 undo — data/.run/undo.json의 { "query": "..." }로 지원/포기 표시를 되돌린다.
import path from "node:path";
import { rm } from "node:fs/promises";
import { RECORD_PATH, RUN_DIR } from "./paths.mjs";
import { readJSON } from "./io.mjs";
import { todayKST } from "./dates.mjs";
import { runUndo } from "./undo.mjs";

const argsPath = path.join(RUN_DIR, "undo.json");
const args = await readJSON(argsPath, null);
if (!args?.query) {
  console.log("data/.run/undo.json에 { \"query\": \"회사명, 제목 일부 또는 id\" }를 적어 주세요.");
  process.exitCode = 2;
} else {
  const out = await runUndo(RECORD_PATH, String(args.query), todayKST());
  await rm(argsPath, { force: true });
  if (out.length === 0) console.log(`되돌릴 공고가 없습니다: ${args.query}`);
  else for (const o of out) console.log(`되돌림: ${o.id} · ${o.company} — ${o.title}`);
}
