import { daysBetween } from "../dates.mjs";

export const SITE_LABELS = { wanted: "원티드", saramin: "사람인" };
export const SORT_LABELS = { deadline: "마감 임박순", recent: "최신 등록순", career: "경력 적합순" };

function wantCareerLabel({ min, max }) {
  if (min === 0 && max === 0) return "신입";
  if (max === null || max === undefined) return `경력 ${min}년 이상`;
  if (min === max) return `경력 ${min}년`;
  return `경력 ${min}~${max}년`;
}

function postingCareerLabel(entry) {
  const c = entry.career;
  if (!c || c.kind === "any") return entry.careerText || "경력무관";
  if (c.min === 0 && c.max === 0) return "경력 신입";
  return wantCareerLabel(c);
}

function deadlineLabel(entry, today) {
  if (!entry.deadline) return entry.deadlineText || "상시채용";
  const [, m, d] = entry.deadline.split("-");
  const left = daysBetween(today, entry.deadline);
  return `마감 ${m}/${d} (${left === 0 ? "D-day" : `D-${left}`})`;
}

function siteSummary(r) {
  if (!r.ok) return `${r.label} 실패 ❌ (${r.error ?? "알 수 없는 오류"})`;
  if (r.count === 0) return `${r.label} 0건 ⚠️ (확인 필요)`;
  return `${r.label} ${r.count}건 ✅`;
}

function renderEntry(entry, today) {
  const sites = [...new Set(entry.links.map((l) => SITE_LABELS[l.site] ?? l.site))].join(" · ");
  const detail = [postingCareerLabel(entry), entry.location, deadlineLabel(entry, today)].filter(Boolean).join(" · ");
  const links = entry.links.map((l) => `[${SITE_LABELS[l.site] ?? l.site}](${l.url})`).join(" · ");
  const lines = [`### ${entry.title} — ${entry.company} · ${sites}`, `- ${detail}`];
  if (entry.skills?.length) lines.push(`- 기술: ${entry.skills.join(", ")}`);
  lines.push(`- id: ${entry.ids.join(" · ")} · ${links}`, "- 상태: ", "");
  return lines.join("\n");
}

/** 결과 md 전체를 만든다. */
export function renderReport({ date, conditions, siteResults, fresh, existing }) {
  const cond = [
    conditions.jobs.join(", "),
    wantCareerLabel(conditions.career),
    conditions.locations.join(", "),
    `정렬: ${SORT_LABELS[conditions.sort] ?? conditions.sort}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const out = [
    `# 채용 공고 — ${date}`,
    `조건: ${cond}`,
    `수집: ${siteResults.map(siteSummary).join(" · ")}`,
    "",
    "> 각 공고의 `상태:` 뒤에 `지원` 또는 `포기`라고 적으면 다음 실행부터 제외됩니다.",
    "",
    `## 🆕 새 공고 (${fresh.length})`,
    "",
    ...fresh.map((e) => renderEntry(e, date)),
    `## 기존 공고 (${existing.length})`,
    "",
    ...existing.map((e) => renderEntry(e, date)),
  ];
  return out.join("\n");
}
