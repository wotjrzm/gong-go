import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeWanted, buildWantedListUrls, collectWanted } from "../src/collectors/wanted.mjs";

const raw = JSON.parse(await readFile(new URL("./fixtures/wanted-raw.json", import.meta.url), "utf8"));
const one = (list, detail = {}) =>
  normalizeWanted([
    {
      list: { id: 1, position: "p", company: { name: "c" }, address: { location: "서울", district: "강남구" }, annual_from: 3, annual_to: 5, is_newbie: false, skill_tags: [], ...list },
      detail: { due_time: null, skill_tags: [], ...detail },
    },
  ])[0];

export const tests = {
  "id·url 형식": () => {
    const out = normalizeWanted(raw);
    assert.equal(out.length, raw.length);
    for (const p of out) {
      assert.match(p.id, /^wanted-\d+$/);
      assert.equal(p.url, `https://www.wanted.co.kr/wd/${p.id.slice(7)}`);
      assert.equal(p.site, "wanted");
    }
  },
  "필수 필드가 문자열": () => {
    for (const p of normalizeWanted(raw)) {
      for (const k of ["title", "company", "location", "careerText", "deadlineText"]) assert.equal(typeof p[k], "string", k);
      assert.ok(p.title && p.company, JSON.stringify(p));
    }
  },
  "상시채용은 deadline null (fixture의 402959)": () => {
    const p = normalizeWanted(raw).find((x) => x.id === "wanted-402959");
    assert.equal(p.deadline, null);
    assert.equal(p.deadlineText, "상시채용");
  },
  "due_time은 날짜만": () => {
    const p = normalizeWanted(raw).find((x) => x.id === "wanted-360167");
    assert.equal(p.deadline, "2027-01-03");
  },
  "경력: 범위·상한 없음·신입·무관": () => {
    assert.deepEqual(one({ annual_from: 3, annual_to: 5 }).career, { kind: "range", min: 3, max: 5 });
    assert.equal(one({ annual_from: 3, annual_to: 5 }).careerText, "경력 3~5년");
    assert.deepEqual(one({ annual_from: 10, annual_to: 100 }).career, { kind: "range", min: 10, max: null });
    assert.deepEqual(one({ annual_from: 0, annual_to: 0, is_newbie: true }).career, { kind: "range", min: 0, max: 0 });
    assert.deepEqual(one({ annual_from: 0, annual_to: 100, is_newbie: true }).career, { kind: "any" });
  },
  "지역·기술": () => {
    const p = one({}, { skill_tags: [{ text: "Python" }, "Spark"] });
    assert.equal(p.location, "서울 강남구");
    assert.deepEqual(p.skills, ["Python", "Spark"]);
  },
  "collectWanted: 첫 쿼리가 maxPerSite를 다 쓰지 않고 쿼리마다 몫을 나눔": async () => {
    const page = {
      goto: async () => {},
      fetch: async (url) => {
        if (url.includes("/details")) return { ok: true, status: 200, body: JSON.stringify({ data: { job: { due_time: null } } }) };
        const group = Number(url.match(/job_group_id=(\d+)/)[1]);
        const offset = Number(url.match(/offset=(\d+)/)[1]);
        const data = Array.from({ length: 20 }, (_, i) => ({
          id: group * 1000 + offset + i,
          position: "p",
          company: { name: `c${group}` },
          address: {},
          annual_from: 3,
          annual_to: 5,
        }));
        return { ok: true, status: 200, body: JSON.stringify({ data, links: { next: url.replace(/offset=\d+/, `offset=${offset + 20}`) } }) };
      },
    };
    const task = { page: () => page };
    const out = await collectWanted(task, { queries: [{ job_group_id: 518, job_ids: [655] }, { job_group_id: 507, job_ids: [656] }] }, { maxPerSite: 10, gapMs: 0 });
    assert.equal(out.length, 10);
    assert.equal(out.filter((x) => x.company === "c507").length, 5);
  },
  "목록 URL: 그룹별 query, years·locations 반복": () => {
    const urls = buildWantedListUrls({ queries: [{ job_group_id: 518, job_ids: [655, 1634] }], years: [3, 5], locations: ["seoul.all"] }, 20);
    assert.deepEqual(urls, [
      "/api/chaos/navigation/v1/results?job_group_id=518&job_ids=655&job_ids=1634&country=kr&job_sort=job.latest_order&years=3&years=5&locations=seoul.all&limit=20&offset=0",
    ]);
    const all = buildWantedListUrls({ queries: [{ job_group_id: 507, job_ids: [656] }] }, 20);
    assert.ok(all[0].includes("years=-1") && all[0].includes("locations=all"), all[0]);
  },
};
