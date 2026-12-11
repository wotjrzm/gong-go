// 사람인 수집기. 파라미터 설명은 skill/reference/sites.md 참고.
import { parseCareerText } from "../career.mjs";

const ORIGIN = "https://www.saramin.co.kr";
const GAP_MS = 300;
const PAGE_SIZE = 40;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function addDays(date, n) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

/** "~ 12/20(금)", "오늘마감", "채용시" 등을 "YYYY-MM-DD" 또는 null로. 연도는 오늘보다 앞선 달이면 다음 해. */
export function parseSaraminDeadline(text, today) {
  const t = String(text ?? "").trim();
  if (/오늘\s*마감/.test(t)) return today;
  if (/내일\s*마감/.test(t)) return addDays(today, 1);
  const m = t.match(/(\d{1,2})\/(\d{1,2})/);
  if (!m) return null;
  const [ty, tm] = today.split("-").map(Number);
  const month = Number(m[1]);
  const year = month < tm ? ty + 1 : ty;
  return `${year}-${String(month).padStart(2, "0")}-${String(m[2]).padStart(2, "0")}`;
}

function parsePosted(day) {
  const m = String(day ?? "").match(/(\d{2})\/(\d{2})\/(\d{2})/);
  return m ? `20${m[1]}-${m[2]}-${m[3]}` : null;
}

/** 검색 결과 DOM에서 뽑은 원시 항목을 Posting으로 바꾼다. */
export function normalizeSaramin(raw, today) {
  return raw
    .filter((r) => r.rec_idx)
    .map((r) => {
      const [location = "", careerText = ""] = r.conditions ?? [];
      const deadline = parseSaraminDeadline(r.date, today);
      return {
        id: `saramin-${r.rec_idx}`,
        site: "saramin",
        title: String(r.title ?? "").trim(),
        company: String(r.company ?? "").trim(),
        url: `${ORIGIN}/zf_user/jobs/relay/view?rec_idx=${r.rec_idx}`,
        location,
        careerText,
        career: parseCareerText(careerText),
        deadline,
        deadlineText: deadline ? deadline.slice(5).replace("-", "/") : String(r.date ?? "").trim() || "상시채용",
        postedAt: parsePosted(r.day),
        skills: [...new Set(r.sectors ?? [])].slice(0, 6),
      };
    });
}

/** sites.saramin 설정으로 검색 결과 page번째 URL을 만든다. */
export function buildSaraminUrl(siteParams, page) {
  const q = new URLSearchParams();
  if (siteParams.cat_kewd?.length) q.set("cat_kewd", siteParams.cat_kewd.join(","));
  if (siteParams.searchword) q.set("searchword", siteParams.searchword);
  const [min, max] = siteParams.years ?? [];
  if (min === 0 && max === 0) {
    q.set("exp_cd", "1");
    q.set("exp_none", "y");
  } else if (min !== undefined) {
    q.set("exp_cd", "2");
    q.set("exp_min", String(min));
    if (max !== undefined && max !== null) q.set("exp_max", String(max));
    q.set("exp_none", "y");
  }
  if (siteParams.loc_mcd?.length) q.set("loc_mcd", siteParams.loc_mcd.join(","));
  q.set("recruitSort", "reg_dt");
  q.set("recruitPage", String(page));
  q.set("recruitPageCount", String(PAGE_SIZE));
  return `${ORIGIN}/zf_user/search/recruit?${q.toString()}`;
}

/** ego TaskSpace의 p1 페이지로 사람인 공고를 모은다. 실패하면 throw. */
export async function collectSaramin(task, siteParams, { maxPerSite = 100, today } = {}) {
  const page = task.page("p1");
  const raw = new Map();
  for (let n = 1; raw.size < maxPerSite; n++) {
    await page.goto(buildSaraminUrl(siteParams, n), { timeout: 30000 });
    const items = await page.evaluate(() => {
      if (!document.querySelector("#recruit_info_list, .content_recruit, .item_recruit")) return null;
      return [...document.querySelectorAll(".item_recruit")].map((el) => ({
        rec_idx: el.getAttribute("value"),
        title: el.querySelector(".job_tit a")?.getAttribute("title") ?? el.querySelector(".job_tit a")?.textContent.trim(),
        company: el.querySelector(".corp_name a")?.textContent.trim(),
        conditions: [...el.querySelectorAll(".job_condition > span")].map((s) => s.textContent.trim().replace(/\s+/g, " ")),
        date: el.querySelector(".job_date .date")?.textContent.trim(),
        day: el.querySelector(".job_day")?.textContent.trim(),
        sectors: [...el.querySelectorAll(".job_sector a")].map((a) => a.textContent.trim()),
      }));
    });
    if (items === null) throw new Error("사람인 검색 결과 영역을 찾지 못함 (화면 구조 변경 또는 차단)");
    const before = raw.size;
    for (const it of items) if (raw.size < maxPerSite && it.rec_idx && !raw.has(it.rec_idx)) raw.set(it.rec_idx, it);
    if (items.length < PAGE_SIZE || raw.size === before) break;
    await sleep(GAP_MS);
  }
  return normalizeSaramin([...raw.values()], today);
}
