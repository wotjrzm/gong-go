import assert from "node:assert/strict";
import { todayKST, daysBetween } from "../src/dates.mjs";

export const tests = {
  "todayKST: UTC 15:30은 한국 날짜로 다음날": () =>
    assert.equal(todayKST(new Date("2026-12-11T15:30:00Z")), "2026-12-12"),
  "todayKST: UTC 14:59는 같은 날": () =>
    assert.equal(todayKST(new Date("2026-12-11T14:59:00Z")), "2026-12-11"),
  "daysBetween: 9일": () => assert.equal(daysBetween("2026-12-11", "2026-12-20"), 9),
  "daysBetween: 해 넘김·음수": () => {
    assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
    assert.equal(daysBetween("2026-12-11", "2026-12-10"), -1);
  },
};
