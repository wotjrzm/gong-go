const ID_RE = /(wanted|saramin)-\d+/g;
const STATUS_RE = /^-\s*상태\s*[:：]\s*(\S*)\s*$/;
const VALID = new Set(["지원", "포기"]);

/**
 * md를 `### ` 블록으로 나눠 id·상태·제목·회사·첫 링크를 읽는다.
 * id 줄이 없는 블록은 건너뛴다. status는 지원/포기가 아니면 null.
 */
export function parseBlocks(md) {
  const blocks = [];
  for (const chunk of md.split(/^### /m).slice(1)) {
    const lines = chunk.split(/\r?\n/);
    const idLine = lines.find((l) => /^-\s*id\s*[:：]/.test(l));
    if (!idLine) continue;
    const ids = idLine.match(ID_RE) ?? [];
    if (ids.length === 0) continue;
    let status = null;
    for (const l of lines) {
      const m = l.trim().match(STATUS_RE);
      if (m) status = VALID.has(m[1]) ? m[1] : null;
    }
    const [title = "", rest = ""] = lines[0].split(" — ");
    const company = rest.split(" · ")[0] ?? "";
    const url = idLine.match(/\]\((\S+?)\)/)?.[1] ?? "";
    blocks.push({ ids, status, title: title.trim(), company: company.trim(), url });
  }
  return blocks;
}

/** 지원/포기로 표시된 블록만 { ids, status }로 돌려준다. */
export function parseMarks(md) {
  return parseBlocks(md)
    .filter((b) => b.status)
    .map(({ ids, status }) => ({ ids, status }));
}
