const DAY = 24 * 60 * 60 * 1000;

/** 한국 시간 기준 오늘 날짜 "YYYY-MM-DD" */
export function todayKST(now = new Date()) {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** b − a (일 단위). 둘 다 "YYYY-MM-DD" */
export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
}
