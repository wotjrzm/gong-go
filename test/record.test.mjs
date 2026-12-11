import assert from "node:assert/strict";
import path from "node:path";
import { rm, mkdir } from "node:fs/promises";
import { writeText } from "../src/io.mjs";
import { RUN_DIR } from "../src/paths.mjs";
import { emptyRecord, applyMarks, absorbResultFiles, markSeen, isDone, undoMarks } from "../src/record.mjs";

const dir = path.join(RUN_DIR, "test-record");
const fresh = async () => {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
};
const block = (id, status = "", title = "데이터 엔지니어", company = "토스") =>
  `### ${title} — ${company} · 원티드\n- 경력 3~5년\n- id: ${id} · [원티드](https://w/${id})\n- 상태: ${status}\n`;

export const tests = {
  "applyMarks: 묶인 id 모두 같은 상태": () => {
    const rec = emptyRecord();
    const n = applyMarks(rec, [{ ids: ["wanted-1", "saramin-2"], status: "포기" }], { file: "f.md", today: "2026-12-11" });
    assert.equal(n, 2);
    assert.equal(rec.items["wanted-1"].status, "포기");
    assert.equal(rec.items["saramin-2"].status, "포기");
  },
  "absorbResultFiles: 나중 파일이 이김": async () => {
    await fresh();
    await writeText(path.join(dir, "공고_2026-12-10.md"), block("wanted-1", "지원"));
    await writeText(path.join(dir, "공고_2026-12-11.md"), block("wanted-1", "포기"));
    const rec = emptyRecord();
    await absorbResultFiles(rec, dir, "2026-12-11");
    assert.equal(rec.items["wanted-1"].status, "포기");
    assert.equal(rec.items["wanted-1"].markedIn, "공고_2026-12-11.md");
    assert.equal(rec.items["wanted-1"].company, "토스");
  },
  "absorbResultFiles: 표시 없는 나중 파일은 이전 표시를 지우지 않음": async () => {
    await fresh();
    await writeText(path.join(dir, "공고_2026-12-10.md"), block("wanted-1", "지원"));
    await writeText(path.join(dir, "공고_2026-12-11.md"), block("wanted-1", ""));
    const rec = emptyRecord();
    await absorbResultFiles(rec, dir, "2026-12-11");
    assert.equal(rec.items["wanted-1"].status, "지원");
  },
  "absorbResultFiles: 결과 폴더가 없어도 0": async () => {
    await rm(dir, { recursive: true, force: true });
    assert.equal(await absorbResultFiles(emptyRecord(), dir, "2026-12-11"), 0);
  },
  "isDone: 결과 파일이 다 지워져도 기록으로 제외": () => {
    const rec = emptyRecord();
    applyMarks(rec, [{ ids: ["wanted-1"], status: "지원" }], { file: "x.md", today: "2026-12-11" });
    assert.equal(isDone(rec, { ids: ["saramin-9", "wanted-1"] }), true);
    assert.equal(isDone(rec, { ids: ["wanted-2"] }), false);
  },
  "markSeen: 기존 상태를 덮지 않고 새 id만 추가": () => {
    const rec = emptyRecord();
    applyMarks(rec, [{ ids: ["wanted-1"], status: "지원" }], { file: "x.md", today: "2026-12-10" });
    markSeen(rec, [{ ids: ["wanted-1", "saramin-3"], title: "t", company: "c", url: "u" }], "2026-12-11");
    assert.equal(rec.items["wanted-1"].status, "지원");
    assert.equal(rec.items["saramin-3"].status, "seen");
    assert.equal(rec.items["saramin-3"].firstSeen, "2026-12-11");
  },
  "undoMarks: 회사명으로 되돌리기": () => {
    const rec = emptyRecord();
    applyMarks(rec, [{ ids: ["wanted-1"], status: "포기" }], {
      file: "x.md",
      today: "2026-12-10",
      lookup: () => ({ title: "데이터 엔지니어", company: "토스", url: "u" }),
    });
    assert.deepEqual(undoMarks(rec, "토스", "2026-12-11"), ["wanted-1"]);
    assert.equal(rec.items["wanted-1"].status, "seen");
    assert.deepEqual(undoMarks(rec, "토스", "2026-12-11"), []);
  },
  "undoMarks: undo 후 같은 표시가 남은 md를 다시 흡수해도 되살아나지 않음": async () => {
    await fresh();
    await writeText(path.join(dir, "공고_2026-12-10.md"), block("wanted-1", "포기"));
    const rec = emptyRecord();
    await absorbResultFiles(rec, dir, "2026-12-10");
    undoMarks(rec, "wanted-1", "2026-12-11");
    await absorbResultFiles(rec, dir, "2026-12-11");
    assert.equal(rec.items["wanted-1"].status, "seen");
  },
};
