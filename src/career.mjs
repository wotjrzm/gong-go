const ANY = Object.freeze({ kind: "any" });

/** 경력 문구를 { kind: "range", min, max|null } 또는 { kind: "any" }로 바꾼다. */
export function parseCareerText(text) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!t || /무관/.test(t)) return { ...ANY };
  if (/신입/.test(t) && /경력/.test(t)) return { ...ANY };
  if (/신입/.test(t)) return { kind: "range", min: 0, max: 0 };
  const range = t.match(/(\d+)\s*년?\s*[~\-–]\s*(\d+)/);
  if (range) return { kind: "range", min: Number(range[1]), max: Number(range[2]) };
  const atLeast = t.match(/(\d+)\s*년?/);
  if (atLeast) return { kind: "range", min: Number(atLeast[1]), max: null };
  return { ...ANY };
}

/**
 * 공고 경력이 원하는 경력 범위에 얼마나 맞는지.
 * 1 = 공고 범위가 원하는 범위를 포함, 2 = 일부 겹침, 3 = 무관/신입·경력, null = 안 맞음.
 */
export function careerRank(career, want) {
  if (!career || career.kind === "any") return 3;
  const pMax = career.max ?? Infinity;
  const wMax = want.max ?? Infinity;
  if (career.min <= want.min && pMax >= wMax) return 1;
  if (career.min <= wMax && want.min <= pMax) return 2;
  return null;
}
