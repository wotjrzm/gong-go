import path from "node:path";
import { readdir } from "node:fs/promises";
import { readText } from "./io.mjs";
import { parseBlocks } from "./markdown/parse.mjs";

const DONE = new Set(["지원", "포기"]);

export function emptyRecord() {
  return { version: 1, items: {} };
}

function ensure(record, id, today, meta = {}) {
  const item = (record.items[id] ??= {
    status: "seen",
    title: "",
    company: "",
    url: "",
    firstSeen: today,
    updated: today,
  });
  for (const k of ["title", "company", "url"]) if (meta[k]) item[k] = meta[k];
  return item;
}

/**
 * 표시를 기록에 반영하고 바뀐 id 수를 돌려준다.
 * 각 표시는 "파일:상태" 키로 남긴다. undoMarks로 무시하게 된 키는 다시 적용하지 않는다.
 */
export function applyMarks(record, marks, { file, today, lookup }) {
  let changed = 0;
  for (const { ids, status } of marks) {
    const key = `${file}:${status}`;
    for (const id of ids) {
      const item = ensure(record, id, today, lookup?.(id));
      if (item.ignored?.includes(key)) continue;
      (item.marks ??= []).includes(key) || item.marks.push(key);
      if (item.status !== status) {
        item.status = status;
        item.updated = today;
        changed++;
      }
      item.markedIn = file;
    }
  }
  return changed;
}

/** 결과 폴더의 공고_*.md를 날짜순으로 읽어 표시를 흡수한다. 나중 파일이 이긴다. */
export async function absorbResultFiles(record, resultsDir, today) {
  let names;
  try {
    names = (await readdir(resultsDir)).filter((n) => /^공고_.*\.md$/.test(n)).sort();
  } catch (err) {
    if (err?.code === "ENOENT") return 0;
    throw err;
  }
  let changed = 0;
  for (const name of names) {
    const md = await readText(path.join(resultsDir, name));
    if (!md) continue;
    const blocks = parseBlocks(md);
    const meta = new Map();
    for (const b of blocks) for (const id of b.ids) meta.set(id, b);
    const marks = blocks.filter((b) => b.status).map(({ ids, status }) => ({ ids, status }));
    changed += applyMarks(record, marks, { file: name, today, lookup: (id) => meta.get(id) });
  }
  return changed;
}

/**
 * 결과 파일을 새로 쓰기 직전에 부른다. 그 파일 이름으로 남긴 표시 키(marks·ignored)를 지워,
 * 새로 쓴 파일에 사용자가 다시 적은 표시가 예전 undo 때문에 무시되지 않게 한다.
 */
export function forgetFileKeys(record, file) {
  const prefix = `${file}:`;
  for (const item of Object.values(record.items)) {
    if (item.marks) item.marks = item.marks.filter((k) => !k.startsWith(prefix));
    if (item.ignored) item.ignored = item.ignored.filter((k) => !k.startsWith(prefix));
  }
}

/** 기록에 없는 id만 seen으로 추가한다. */
export function markSeen(record, entries, today) {
  for (const e of entries) {
    for (const id of e.ids) {
      if (!record.items[id]) ensure(record, id, today, e);
    }
  }
}

/** entry의 ids 중 하나라도 지원/포기면 true. */
export function isDone(record, entry) {
  return entry.ids.some((id) => DONE.has(record.items[id]?.status));
}

/**
 * id가 같거나 제목·회사에 query가 들어간 지원/포기 항목을 seen으로 되돌린다.
 * 지금까지의 표시 키를 ignored로 옮겨, 같은 md를 다시 흡수해도 되살아나지 않게 한다.
 */
export function undoMarks(record, query, today) {
  const q = query.trim();
  const undone = [];
  if (!q) return undone;
  for (const [id, item] of Object.entries(record.items)) {
    if (!DONE.has(item.status)) continue;
    if (id !== q && !item.title.includes(q) && !item.company.includes(q)) continue;
    item.ignored = [...new Set([...(item.ignored ?? []), ...(item.marks ?? [])])];
    item.marks = [];
    item.status = "seen";
    item.updated = today;
    delete item.markedIn;
    undone.push(id);
  }
  return undone;
}
