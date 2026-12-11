import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeSaramin, parseSaraminDeadline, buildSaraminUrl } from "../src/collectors/saramin.mjs";

const raw = JSON.parse(await readFile(new URL("./fixtures/saramin-raw.json", import.meta.url), "utf8"));
const today = "2026-12-11";

export const tests = {
  "id·url 형식": () => {
    const out = normalizeSaramin(raw, today);
    assert.equal(out.length, raw.length);
    for (const p of out) {
      assert.match(p.id, /^saramin-\d+$/);
      assert.ok(p.url.endsWith(`rec_idx=${p.id.slice(8)}`), p.url);
      assert.ok(p.title && p.company, JSON.stringify(p));
    }
  },
  "fixture: 지역·경력·등록일": () => {
    const p = normalizeSaramin(raw, today).find((x) => x.id === "saramin-55816189");
    assert.equal(p.location, "서울 강남구");
    assert.deepEqual(p.career, { kind: "range", min: 3, max: null });
    assert.equal(p.postedAt, "2026-12-11");
    assert.equal(p.deadline, "2027-01-10");
  },
  "fixture: 채용시는 deadline null": () => {
    const p = normalizeSaramin(raw, today).find((x) => x.id === "saramin-55816289");
    assert.equal(p.deadline, null);
    assert.equal(p.deadlineText, "채용시");
  },
  "마감 표기 해석": () => {
    assert.equal(parseSaraminDeadline("~ 12/20(금)", today), "2026-12-20");
    assert.equal(parseSaraminDeadline("~12/20(금)", today), "2026-12-20");
    assert.equal(parseSaraminDeadline("~ 01/05(월)", today), "2027-01-05");
    assert.equal(parseSaraminDeadline("~ 12/10(목)", today), "2026-12-10");
    assert.equal(parseSaraminDeadline("오늘마감", today), "2026-12-11");
    assert.equal(parseSaraminDeadline("내일마감", today), "2026-12-12");
    assert.equal(parseSaraminDeadline("상시채용", today), null);
    assert.equal(parseSaraminDeadline("채용시", today), null);
    assert.equal(parseSaraminDeadline(undefined, today), null);
  },
  "검색 URL: 경력·지역·코드": () => {
    const u = buildSaraminUrl({ cat_kewd: [83, 109], years: [3, 5], loc_mcd: ["101000"] }, 2);
    assert.equal(
      u,
      "https://www.saramin.co.kr/zf_user/search/recruit?cat_kewd=83%2C109&exp_cd=2&exp_min=3&exp_max=5&exp_none=y&loc_mcd=101000&recruitSort=reg_dt&recruitPage=2&recruitPageCount=40",
    );
    assert.ok(buildSaraminUrl({ cat_kewd: [83], years: [0, 0] }, 1).includes("exp_cd=1&exp_none=y"));
    assert.ok(!buildSaraminUrl({ cat_kewd: [83] }, 1).includes("exp_cd"));
  },
};
