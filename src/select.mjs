import { careerRank } from "./career.mjs";
import { isDone } from "./record.mjs";

// null은 항상 맨 뒤
const asc = (a, b) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1);
const desc = (a, b) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a > b ? -1 : 1);

function comparator(sort, want) {
  const byDeadline = (x, y) => asc(x.deadline ?? null, y.deadline ?? null);
  const byRecent = (x, y) => desc(x.postedAt ?? null, y.postedAt ?? null);
  if (sort === "recent") return (x, y) => byRecent(x, y) || byDeadline(x, y);
  if (sort === "career")
    return (x, y) => careerRank(x.career, want) - careerRank(y.career, want) || byDeadline(x, y);
  return (x, y) => byDeadline(x, y) || byRecent(x, y);
}

/** 처리됨·마감 지남·경력 불일치를 빼고 새/기존으로 나눠 정렬한다. */
export function selectEntries(entries, { record, conditions, today }) {
  const fresh = [];
  const existing = [];
  for (const e of entries) {
    if (isDone(record, e)) continue;
    if (e.deadline && e.deadline < today) continue;
    if (careerRank(e.career, conditions.career) === null) continue;
    (e.ids.some((id) => record.items[id]) ? existing : fresh).push(e);
  }
  const cmp = comparator(conditions.sort, conditions.career);
  return { fresh: fresh.sort(cmp), existing: existing.sort(cmp) };
}
