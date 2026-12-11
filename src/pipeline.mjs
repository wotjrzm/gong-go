import path from "node:path";
import { readJSON, writeJSON, writeText } from "./io.mjs";
import { emptyRecord, absorbResultFiles, markSeen, forgetFileKeys } from "./record.mjs";
import { mergeDuplicates } from "./merge.mjs";
import { selectEntries } from "./select.mjs";
import { renderReport } from "./markdown/render.mjs";

function siteLine(r) {
  if (!r.ok) return `${r.label} 실패 ❌ (${r.error})`;
  if (r.count === 0) return `${r.label} 0건 ⚠️`;
  return `${r.label} ${r.count}건 ✅`;
}

function buildSummary(file, siteResults, fresh, existing) {
  const lines = [`결과: ${file}`, `수집: ${siteResults.map(siteLine).join(" · ")}`, `새 공고 ${fresh.length} · 기존 ${existing.length}`];
  for (const e of fresh.slice(0, 5)) lines.push(`- ${e.company} — ${e.title} (${e.deadline ?? e.deadlineText})`);
  return lines.join("\n");
}

/**
 * 표시 흡수 → 수집 → 병합 → 선택 → md 쓰기 → 기록 저장.
 * collectors: { site, label, collect: () => Promise<Posting[]> }[]
 */
export async function runPipeline({ conditions, collectors, resultsDir, recordPath, today }) {
  const record = await readJSON(recordPath, emptyRecord());
  await absorbResultFiles(record, resultsDir, today);

  const siteResults = [];
  const postings = [];
  for (const c of collectors) {
    try {
      const got = await c.collect();
      postings.push(...got);
      siteResults.push({ site: c.site, label: c.label, ok: true, count: got.length });
    } catch (err) {
      siteResults.push({ site: c.site, label: c.label, ok: false, count: 0, error: String(err?.message ?? err).split("\n")[0] });
    }
  }

  const allFailed = siteResults.length > 0 && siteResults.every((r) => !r.ok);
  const name = `공고_${today}.md`;
  const file = path.join(resultsDir, name);
  if (allFailed) {
    // 전부 실패면 오늘 파일(작업 중인 목록)을 빈 결과로 덮어쓰지 않는다. 흡수한 표시는 저장한다.
    await writeJSON(recordPath, record);
    const summary = `수집: ${siteResults.map(siteLine).join(" · ")}\n모든 사이트 수집에 실패해서 결과 파일을 바꾸지 않았습니다.`;
    return { file, siteResults, allFailed, summary };
  }

  const { fresh, existing } = selectEntries(mergeDuplicates(postings), { record, conditions, today });
  forgetFileKeys(record, name);
  await writeText(file, renderReport({ date: today, conditions, siteResults, fresh, existing }));
  markSeen(record, fresh, today);
  await writeJSON(recordPath, record);

  return { file, siteResults, allFailed, summary: buildSummary(file, siteResults, fresh, existing) };
}
