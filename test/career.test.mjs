import assert from "node:assert/strict";
import { parseCareerText, careerRank } from "../src/career.mjs";

const R = (min, max) => ({ kind: "range", min, max });
const ANY = { kind: "any" };

export const tests = {
  "parse: 신입": () => assert.deepEqual(parseCareerText("신입"), R(0, 0)),
  "parse: 범위": () => {
    assert.deepEqual(parseCareerText("경력 3~5년"), R(3, 5));
    assert.deepEqual(parseCareerText("경력 3-5년"), R(3, 5));
  },
  "parse: 이상": () => {
    assert.deepEqual(parseCareerText("경력 3년 이상"), R(3, null));
    assert.deepEqual(parseCareerText("경력 2년↑"), R(2, null));
  },
  "parse: 무관·신입경력·빈값·이상한 값은 any": () => {
    for (const t of ["신입·경력", "신입/경력", "경력무관", "", "협의", undefined]) {
      assert.deepEqual(parseCareerText(t), ANY, String(t));
    }
  },
  "rank: 포함 1, 일부 겹침 2, any 3, 안 맞음 null": () => {
    assert.equal(careerRank(R(2, 7), { min: 3, max: 5 }), 1);
    assert.equal(careerRank(R(4, 8), { min: 3, max: 5 }), 2);
    assert.equal(careerRank(ANY, { min: 3, max: 5 }), 3);
    assert.equal(careerRank(R(0, 0), { min: 3, max: 5 }), null);
  },
  "rank: 상한 없음끼리": () => {
    assert.equal(careerRank(R(3, null), { min: 3, max: null }), 1);
    assert.equal(careerRank(R(1, 5), { min: 3, max: null }), 2);
  },
};
