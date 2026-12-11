import assert from "node:assert/strict";
import { mergeDuplicates } from "../src/merge.mjs";

const p = (over) => ({
  id: "wanted-1",
  site: "wanted",
  title: "데이터 엔지니어",
  company: "토스",
  url: "https://w/1",
  location: "서울",
  careerText: "경력 3~5년",
  career: { kind: "range", min: 3, max: 5 },
  deadline: null,
  deadlineText: "",
  postedAt: null,
  skills: [],
  ...over,
});

export const tests = {
  "정규화 후 같은 회사·제목은 병합": () => {
    const out = mergeDuplicates([
      p({ company: "(주)토스", title: "데이터 엔지니어 (Data Engineer)" }),
      p({ id: "saramin-2", site: "saramin", url: "https://s/2", company: "토스", title: "데이터엔지니어" }),
    ]);
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].ids, ["wanted-1", "saramin-2"]);
    assert.deepEqual(out[0].links, [
      { site: "wanted", url: "https://w/1" },
      { site: "saramin", url: "https://s/2" },
    ]);
  },
  "다른 회사 같은 제목은 병합 안 함": () => {
    const out = mergeDuplicates([p({}), p({ id: "saramin-2", site: "saramin", company: "당근" })]);
    assert.equal(out.length, 2);
  },
  "병합 시 비어 있는 마감·기술은 다른 쪽 값으로 채움": () => {
    const out = mergeDuplicates([
      p({}),
      p({ id: "saramin-2", site: "saramin", deadline: "2026-12-20", deadlineText: "~12/20", skills: ["Spark"] }),
    ]);
    assert.equal(out[0].deadline, "2026-12-20");
    assert.deepEqual(out[0].skills, ["Spark"]);
  },
  "같은 사이트의 다른 공고는 제목이 비슷해도 병합 안 함": () => {
    const out = mergeDuplicates([
      p({ id: "wanted-1", title: "[결제팀] 백엔드 개발자" }),
      p({ id: "wanted-2", title: "[광고팀] 백엔드 개발자" }),
    ]);
    assert.equal(out.length, 2);
  },
  "같은 id 중복은 하나로": () => {
    const out = mergeDuplicates([p({}), p({})]);
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].ids, ["wanted-1"]);
  },
};
