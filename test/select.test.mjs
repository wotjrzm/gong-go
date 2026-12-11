import assert from "node:assert/strict";
import { selectEntries } from "../src/select.mjs";
import { emptyRecord, applyMarks, markSeen } from "../src/record.mjs";

let n = 0;
const e = (over = {}) => {
  const id = over.id ?? `wanted-${++n}`;
  return {
    id,
    site: "wanted",
    title: id,
    company: "c",
    url: "u",
    location: "",
    careerText: "",
    career: { kind: "range", min: 3, max: 5 },
    deadline: null,
    deadlineText: "",
    postedAt: null,
    skills: [],
    ids: [id],
    links: [{ site: "wanted", url: "u" }],
    ...over,
  };
};
const cond = (sort, career = { min: 3, max: 5 }) => ({ sort, career });
const today = "2026-12-11";
const titles = (xs) => xs.map((x) => x.title);

export const tests = {
  "처리된 공고 제외, seen은 existing, 나머지 fresh": () => {
    const rec = emptyRecord();
    applyMarks(rec, [{ ids: ["wanted-100"], status: "지원" }], { file: "f", today });
    markSeen(rec, [{ ids: ["wanted-101"], title: "", company: "", url: "" }], today);
    const { fresh, existing } = selectEntries([e({ id: "wanted-100" }), e({ id: "wanted-101" }), e({ id: "wanted-102" })], {
      record: rec,
      conditions: cond("deadline"),
      today,
    });
    assert.deepEqual(titles(fresh), ["wanted-102"]);
    assert.deepEqual(titles(existing), ["wanted-101"]);
  },
  "마감 지난 공고 제외, 오늘 마감·마감 없음은 유지": () => {
    const { fresh } = selectEntries(
      [e({ title: "어제", deadline: "2026-12-10" }), e({ title: "오늘", deadline: today }), e({ title: "상시" })],
      { record: emptyRecord(), conditions: cond("deadline"), today },
    );
    assert.deepEqual(titles(fresh), ["오늘", "상시"]);
  },
  "경력 안 맞는 공고 제외": () => {
    const { fresh } = selectEntries([e({ title: "신입", career: { kind: "range", min: 0, max: 0 } }), e({ title: "맞음" })], {
      record: emptyRecord(),
      conditions: cond("deadline"),
      today,
    });
    assert.deepEqual(titles(fresh), ["맞음"]);
  },
  "정렬 deadline: 날짜 오름차순, null 맨 뒤": () => {
    const { fresh } = selectEntries(
      [e({ title: "없음" }), e({ title: "20일", deadline: "2026-12-20" }), e({ title: "15일", deadline: "2026-12-15" })],
      { record: emptyRecord(), conditions: cond("deadline"), today },
    );
    assert.deepEqual(titles(fresh), ["15일", "20일", "없음"]);
  },
  "정렬 recent: 등록일 내림차순, null 맨 뒤": () => {
    const { fresh } = selectEntries(
      [e({ title: "없음" }), e({ title: "1일", postedAt: "2026-12-01" }), e({ title: "10일", postedAt: "2026-12-10" })],
      { record: emptyRecord(), conditions: cond("recent"), today },
    );
    assert.deepEqual(titles(fresh), ["10일", "1일", "없음"]);
  },
  "정렬 career: 순위 1→2→3, 같은 순위는 마감 임박순": () => {
    const { fresh } = selectEntries(
      [
        e({ title: "any", career: { kind: "any" } }),
        e({ title: "겹침", career: { kind: "range", min: 4, max: 8 } }),
        e({ title: "포함-늦게", career: { kind: "range", min: 2, max: 7 }, deadline: "2026-12-30" }),
        e({ title: "포함-빨리", career: { kind: "range", min: 2, max: 7 }, deadline: "2026-12-12" }),
      ],
      { record: emptyRecord(), conditions: cond("career"), today },
    );
    assert.deepEqual(titles(fresh), ["포함-빨리", "포함-늦게", "겹침", "any"]);
  },
};
