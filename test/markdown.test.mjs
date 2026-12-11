import assert from "node:assert/strict";
import { renderReport } from "../src/markdown/render.mjs";
import { parseMarks, parseBlocks } from "../src/markdown/parse.mjs";

const conditions = {
  version: 1,
  field: ["IT", "데이터/AI"],
  jobs: ["데이터 엔지니어", "ML 엔지니어"],
  career: { min: 3, max: 5 },
  locations: ["서울"],
  sort: "deadline",
  maxPerSite: 100,
  sites: { wanted: {}, saramin: {} },
};

const entry = (over = {}) => ({
  id: "wanted-1",
  site: "wanted",
  title: "데이터 엔지니어",
  company: "토스",
  url: "https://w/1",
  location: "서울 강남",
  careerText: "경력 3~5년",
  career: { kind: "range", min: 3, max: 5 },
  deadline: "2026-12-20",
  deadlineText: "12/20",
  postedAt: "2026-12-01",
  skills: ["Python", "Spark"],
  ids: ["wanted-1", "saramin-2"],
  links: [
    { site: "wanted", url: "https://w/1" },
    { site: "saramin", url: "https://s/2" },
  ],
  ...over,
});

const siteResults = [
  { site: "wanted", label: "원티드", ok: true, count: 34 },
  { site: "saramin", label: "사람인", ok: false, count: 0, error: "timeout" },
];

const render = (over = {}) =>
  renderReport({ date: "2026-12-11", conditions, siteResults, fresh: [entry()], existing: [], ...over });

export const tests = {
  "render: 헤더·섹션·항목 형식": () => {
    const md = render();
    for (const line of [
      "# 채용 공고 — 2026-12-11",
      "조건: 데이터 엔지니어, ML 엔지니어 · 경력 3~5년 · 서울 · 정렬: 마감 임박순",
      "수집: 원티드 34건 ✅ · 사람인 실패 ❌ (timeout)",
      "## 🆕 새 공고 (1)",
      "## 기존 공고 (0)",
      "### 데이터 엔지니어 — 토스 · 원티드",
      "- 경력 3~5년 · 서울 강남 · 마감 12/20 (D-9)",
      "- 기술: Python, Spark",
      "- id: wanted-1 · saramin-2 · [원티드](https://w/1) · [사람인](https://s/2)",
      "- 상태: ",
    ]) {
      assert.ok(md.includes(line), `없음: ${line}\n---\n${md}`);
    }
  },
  "render: 마감 없음은 상시채용, 기술 없으면 기술 줄 생략": () => {
    const md = render({ fresh: [entry({ deadline: null, deadlineText: "상시채용", skills: [] })] });
    assert.ok(md.includes("· 상시채용"), md);
    assert.ok(!md.includes("- 기술:"), md);
  },
  "render: 오류 없이 0건이면 확인 필요 경고": () => {
    const md = render({ siteResults: [{ site: "wanted", label: "원티드", ok: true, count: 0 }] });
    assert.ok(md.includes("원티드 0건 ⚠️ (확인 필요)"), md);
  },
  "render: 공고 경력 신입·any 표기": () => {
    const md = render({
      fresh: [
        entry({ career: { kind: "range", min: 0, max: 0 }, careerText: "신입" }),
        entry({ career: { kind: "any" }, careerText: "경력무관" }),
      ],
    });
    assert.ok(md.includes("- 경력 신입 ·"), md);
    assert.ok(md.includes("- 경력무관 ·"), md);
  },
  "render: 조건 경력 표기(이상·신입)": () => {
    const a = render({ conditions: { ...conditions, career: { min: 3, max: null } } });
    assert.ok(a.includes("· 경력 3년 이상 ·"), a);
    const b = render({ conditions: { ...conditions, career: { min: 0, max: 0 } } });
    assert.ok(b.includes("· 신입 ·"), b);
  },
  "parse: 렌더 결과에 상태를 적으면 왕복": () => {
    const md = render().replace("- 상태: ", "- 상태: 지원");
    assert.deepEqual(parseMarks(md), [{ ids: ["wanted-1", "saramin-2"], status: "지원" }]);
  },
  "parse: 느슨한 표기도 인식": () => {
    for (const s of ["- 상태:지원", "- 상태:   포기  ", "- 상태：지원"]) {
      const md = `### a — b · 원티드\n- id: wanted-9\n${s}\n`;
      assert.equal(parseMarks(md).length, 1, s);
    }
  },
  "parse: 다른 값은 무시": () => {
    for (const s of ["- 상태: 지원함", "- 상태: 고민", "- 상태: "]) {
      const md = `### a — b · 원티드\n- id: wanted-9\n${s}\n`;
      assert.deepEqual(parseMarks(md), [], s);
    }
  },
  "parse: id 줄 없는 블록은 무시": () => {
    assert.deepEqual(parseMarks("### a — b\n- 상태: 지원\n"), []);
  },
  "parseBlocks: 제목·회사·첫 링크를 읽음": () => {
    const blocks = parseBlocks(render());
    assert.deepEqual(blocks, [
      { ids: ["wanted-1", "saramin-2"], status: null, title: "데이터 엔지니어", company: "토스", url: "https://w/1" },
    ]);
  },
};
