import assert from "node:assert/strict";
import path from "node:path";
import { rm, mkdir } from "node:fs/promises";
import { readText, writeText, readJSON, writeJSON } from "../src/io.mjs";
import { undoMarks } from "../src/record.mjs";
import { RUN_DIR } from "../src/paths.mjs";
import { runPipeline } from "../src/pipeline.mjs";

const base = path.join(RUN_DIR, "test-pipeline");
const resultsDir = path.join(base, "결과");
const recordPath = path.join(base, "기록.json");
const fresh = async () => {
  await rm(base, { recursive: true, force: true });
  await mkdir(base, { recursive: true });
};

const conditions = {
  version: 1,
  field: ["IT"],
  jobs: ["데이터 엔지니어"],
  career: { min: 3, max: 5 },
  locations: ["서울"],
  sort: "deadline",
  maxPerSite: 10,
  sites: { wanted: {}, saramin: {} },
};

const posting = (id, title, over = {}) => ({
  id,
  site: id.split("-")[0],
  title,
  company: `회사${id}`,
  url: `https://x/${id}`,
  location: "서울",
  careerText: "경력 3~5년",
  career: { kind: "range", min: 3, max: 5 },
  deadline: null,
  deadlineText: "상시채용",
  postedAt: null,
  skills: [],
  ...over,
});

const ok = (site, label, postings) => ({ site, label, collect: async () => postings });
const boom = (site, label, msg) => ({
  site,
  label,
  collect: async () => {
    throw new Error(msg);
  },
});
const run = (collectors, today = "2026-12-11") => runPipeline({ conditions, collectors, resultsDir, recordPath, today });

export const tests = {
  "한 사이트가 throw해도 결과 파일 생성, md와 summary에 실패 사유": async () => {
    await fresh();
    const r = await run([ok("wanted", "원티드", [posting("wanted-1", "A")]), boom("saramin", "사람인", "timeout")]);
    const md = await readText(r.file);
    assert.ok(md.includes("사람인 실패 ❌ (timeout)"), md);
    assert.ok(md.includes("### A — 회사wanted-1"), md);
    assert.ok(r.summary.includes("사람인 실패 ❌ (timeout)"), r.summary);
    assert.equal(path.basename(r.file), "공고_2026-12-11.md");
  },
  "첫 실행: 모두 새 공고, summary에 개수와 상위 공고": async () => {
    await fresh();
    const r = await run([ok("wanted", "원티드", [posting("wanted-1", "A"), posting("wanted-2", "B")])]);
    const md = await readText(r.file);
    assert.ok(md.includes("## 🆕 새 공고 (2)"), md);
    assert.ok(r.summary.includes("새 공고 2 · 기존 0"), r.summary);
    assert.ok(r.summary.includes("회사wanted-1 — A"), r.summary);
    assert.ok(r.summary.includes(r.file), r.summary);
  },
  "두 번째 실행에서 이전 공고는 기존 공고로": async () => {
    await fresh();
    await run([ok("wanted", "원티드", [posting("wanted-1", "A")])], "2026-12-10");
    const r = await run([ok("wanted", "원티드", [posting("wanted-1", "A"), posting("wanted-2", "B")])]);
    const md = await readText(r.file);
    assert.ok(md.includes("## 🆕 새 공고 (1)\n\n### B"), md);
    assert.ok(md.includes("## 기존 공고 (1)\n\n### A"), md);
  },
  "같은 날 재실행: 오늘 파일에 지원을 적으면 결과에서 빠지고 기록에 남음": async () => {
    await fresh();
    const collectors = [ok("wanted", "원티드", [posting("wanted-1", "A"), posting("wanted-2", "B")])];
    const first = await run(collectors);
    const md = await readText(first.file);
    const marked = md.replace(/(### A[\s\S]*?- 상태: )/, "$1지원");
    await writeText(first.file, marked);
    const second = await run(collectors);
    const md2 = await readText(second.file);
    assert.ok(!md2.includes("### A"), md2);
    const rec = await readJSON(recordPath, null);
    assert.equal(rec.items["wanted-1"].status, "지원");
  },
  "결과 폴더를 지우고 실행해도 지원한 공고는 안 나옴": async () => {
    await fresh();
    const collectors = [ok("wanted", "원티드", [posting("wanted-1", "A")])];
    const first = await run(collectors);
    await writeText(first.file, (await readText(first.file)).replace("- 상태: ", "- 상태: 포기"));
    await run(collectors);
    await rm(resultsDir, { recursive: true, force: true });
    const third = await run(collectors, "2026-12-12");
    assert.ok(!(await readText(third.file)).includes("### A"));
  },
  "undo 후 같은 날 재생성된 파일에 다시 포기를 적으면 적용됨": async () => {
    await fresh();
    const collectors = [ok("wanted", "원티드", [posting("wanted-1", "A")])];
    const first = await run(collectors);
    await writeText(first.file, (await readText(first.file)).replace("- 상태: ", "- 상태: 포기"));
    await run(collectors); // 포기 흡수
    const rec = await readJSON(recordPath, null);
    undoMarks(rec, "wanted-1", "2026-12-11");
    await writeJSON(recordPath, rec);
    const third = await run(collectors); // A가 다시 나옴, 오늘 파일 재생성
    assert.ok((await readText(third.file)).includes("### A"));
    await writeText(third.file, (await readText(third.file)).replace("- 상태: ", "- 상태: 포기"));
    const fourth = await run(collectors);
    assert.ok(!(await readText(fourth.file)).includes("### A"), "다시 적은 포기가 무시됨");
  },
  "모든 사이트가 실패하면 오늘 결과 파일을 덮어쓰지 않음": async () => {
    await fresh();
    const first = await run([ok("wanted", "원티드", [posting("wanted-1", "A")])]);
    const before = await readText(first.file);
    const r = await run([boom("wanted", "원티드", "offline")]);
    assert.equal(await readText(first.file), before);
    assert.ok(r.summary.includes("offline"), r.summary);
    assert.ok(r.summary.includes("결과 파일을 바꾸지 않았습니다"), r.summary);
  },
  "모든 사이트 실패면 allFailed": async () => {
    await fresh();
    const r = await run([boom("wanted", "원티드", "x"), boom("saramin", "사람인", "y")]);
    assert.equal(r.allFailed, true);
  },
  "한 번에 최대 30건: 두 사이트가 20건씩 줘도 15건씩 총 30건": async () => {
    await fresh();
    const asked = [];
    const many = (site, label) => ({
      site,
      label,
      collect: async (limit) => {
        asked.push(limit);
        return Array.from({ length: 20 }, (_, i) => posting(`${site}-${i}`, `${site} 공고 ${i}`));
      },
    });
    const r = await runPipeline({ conditions: { ...conditions, maxPerSite: undefined }, collectors: [many("wanted", "원티드"), many("saramin", "사람인")], resultsDir, recordPath, today: "2026-12-11" });
    assert.deepEqual(asked, [15, 15]);
    assert.deepEqual(r.siteResults.map((s) => s.count), [15, 15]);
    assert.ok((await readText(r.file)).includes("## 🆕 새 공고 (30)"));
  },
  "앞 사이트가 덜 모으거나 실패하면 남은 몫을 뒤 사이트가 씀": async () => {
    await fresh();
    const asked = [];
    const give = (site, n) => ({ site, label: site, collect: async (limit) => (asked.push(limit), Array.from({ length: n }, (_, i) => posting(`${site}-${i}`, `${site}${i}`))) });
    const c = { ...conditions, maxPerSite: undefined };
    await runPipeline({ conditions: c, collectors: [give("wanted", 5), give("saramin", 40)], resultsDir, recordPath, today: "2026-12-11" });
    assert.deepEqual(asked, [15, 25]);
    asked.length = 0;
    const failing = { site: "wanted", label: "원티드", collect: async (limit) => { asked.push(limit); throw new Error("x"); } };
    const r = await runPipeline({ conditions: c, collectors: [failing, give("saramin", 40)], resultsDir, recordPath, today: "2026-12-11" });
    assert.deepEqual(asked, [15, 30]);
    assert.equal(r.siteResults[1].count, 30);
  },
  "조건의 maxPerSite가 더 작으면 그 값을 넘지 않음": async () => {
    await fresh();
    const asked = [];
    const give = (site) => ({ site, label: site, collect: async (limit) => (asked.push(limit), []) });
    await runPipeline({ conditions: { ...conditions, maxPerSite: 10 }, collectors: [give("wanted"), give("saramin")], resultsDir, recordPath, today: "2026-12-11" });
    assert.deepEqual(asked, [10, 10]);
  },
};
