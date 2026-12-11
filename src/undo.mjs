import { readJSON, writeJSON } from "./io.mjs";
import { emptyRecord, undoMarks } from "./record.mjs";

/** 기록에서 query에 맞는 지원/포기를 되돌리고 저장한다. 되돌린 공고 목록을 돌려준다. */
export async function runUndo(recordPath, query, today) {
  const record = await readJSON(recordPath, emptyRecord());
  const ids = undoMarks(record, query, today);
  if (ids.length) await writeJSON(recordPath, record);
  return ids.map((id) => ({ id, title: record.items[id].title, company: record.items[id].company }));
}
