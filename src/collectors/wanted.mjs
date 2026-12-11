// 원티드 수집기. 파라미터 설명은 skill/reference/sites.md 참고.
const ORIGIN = "https://www.wanted.co.kr";
const GAP_MS = 300;
const PAGE_SIZE = 20;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function careerOf({ annual_from: from = 0, annual_to: to = 0 }) {
  const max = to >= 100 ? null : to;
  if (from === 0 && max === null) return { career: { kind: "any" }, careerText: "경력무관" };
  if (from === 0 && max === 0) return { career: { kind: "range", min: 0, max: 0 }, careerText: "신입" };
  const careerText =
    max === null ? `경력 ${from}년 이상` : from === 0 ? `신입~${max}년` : from === max ? `경력 ${from}년` : `경력 ${from}~${max}년`;
  return { career: { kind: "range", min: from, max }, careerText };
}

const skillName = (s) => (typeof s === "string" ? s : s?.text ?? s?.title ?? s?.name ?? "");

/** { list, detail } 원시 항목을 Posting으로 바꾼다. */
export function normalizeWanted(raw) {
  return raw.map(({ list, detail = {} }) => {
    const due = detail.due_time ? String(detail.due_time).slice(0, 10) : null;
    const skills = [...(detail.skill_tags ?? []), ...(list.skill_tags ?? [])].map(skillName).filter(Boolean);
    return {
      id: `wanted-${list.id}`,
      site: "wanted",
      title: String(list.position ?? "").trim(),
      company: String(list.company?.name ?? "").trim(),
      url: `${ORIGIN}/wd/${list.id}`,
      location: [list.address?.location, list.address?.district].filter(Boolean).join(" "),
      ...careerOf(list),
      deadline: due,
      deadlineText: due ? due.slice(5).replace("-", "/") : detail.error ? "마감 확인 필요" : "상시채용",
      postedAt: null,
      skills: [...new Set(skills)],
    };
  });
}

/** sites.wanted 설정으로 첫 페이지 목록 URL들(쿼리마다 하나)을 만든다. */
export function buildWantedListUrls(siteParams, limit = PAGE_SIZE) {
  const years = siteParams.years?.length ? siteParams.years : [-1];
  const locations = siteParams.locations?.length ? siteParams.locations : ["all"];
  return (siteParams.queries ?? []).map((q) => {
    const parts = [`job_group_id=${q.job_group_id}`, ...(q.job_ids ?? []).map((id) => `job_ids=${id}`)];
    parts.push("country=kr", "job_sort=job.latest_order");
    parts.push(...years.map((y) => `years=${y}`), ...locations.map((l) => `locations=${l}`));
    parts.push(`limit=${limit}`, "offset=0");
    return `/api/chaos/navigation/v1/results?${parts.join("&")}`;
  });
}

async function getJSON(page, url) {
  const res = await page.fetch(url, { timeout: 20000 });
  if (!res.ok) throw new Error(`원티드 응답 ${res.status}: ${url.split("?")[0]}`);
  return JSON.parse(res.body);
}

/** ego TaskSpace의 p1 페이지로 원티드 공고를 모은다. 실패하면 throw. */
export async function collectWanted(task, siteParams, { maxPerSite = 100, gapMs = GAP_MS } = {}) {
  const page = task.page("p1");
  await page.goto(`${ORIGIN}/wdlist`, { timeout: 30000 });
  const items = new Map();
  const urls = buildWantedListUrls(siteParams);
  // 쿼리마다 몫을 나눠, 첫 쿼리가 maxPerSite를 다 써서 뒤 쿼리 직무가 빠지는 일을 막는다.
  const quota = Math.ceil(maxPerSite / Math.max(urls.length, 1));
  for (let url of urls) {
    let taken = 0;
    while (url && taken < quota && items.size < maxPerSite) {
      const json = await getJSON(page, url);
      for (const item of json.data ?? []) {
        if (taken >= quota || items.size >= maxPerSite) break;
        if (!items.has(item.id)) {
          items.set(item.id, item);
          taken++;
        }
      }
      url = json.links?.next ?? null;
      await sleep(gapMs);
    }
  }
  const raw = [];
  for (const list of items.values()) {
    try {
      const json = await getJSON(page, `/api/chaos/jobs/v4/${list.id}/details`);
      raw.push({ list, detail: json.data?.job ?? {} });
    } catch {
      raw.push({ list, detail: { error: true } });
    }
    await sleep(gapMs);
  }
  return normalizeWanted(raw);
}
