function normalize(text) {
  return String(text ?? "")
    .replace(/\(주\)|㈜|주식회사/g, "")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
}

export const mergeKey = (p) => `${normalize(p.company)}|${normalize(p.title)}`;

/**
 * 사이트 간 같은 공고(회사+제목 정규화)를 하나의 Entry로 묶는다.
 * 같은 사이트의 서로 다른 공고는 묶지 않는다(팀 이름만 다른 공고가 사라지지 않게).
 */
export function mergeDuplicates(postings) {
  const out = [];
  const byKey = new Map();
  for (const p of postings) {
    const key = mergeKey(p);
    const group = byKey.get(key) ?? [];
    byKey.set(key, group);
    if (group.some((e) => e.ids.includes(p.id))) continue;
    const cur = group.find((e) => !e.links.some((l) => l.site === p.site));
    if (!cur) {
      const entry = { ...p, skills: [...(p.skills ?? [])], ids: [p.id], links: [{ site: p.site, url: p.url }] };
      group.push(entry);
      out.push(entry);
      continue;
    }
    cur.ids.push(p.id);
    cur.links.push({ site: p.site, url: p.url });
    if (!cur.deadline && p.deadline) {
      cur.deadline = p.deadline;
      cur.deadlineText = p.deadlineText;
    }
    if (!cur.postedAt && p.postedAt) cur.postedAt = p.postedAt;
    if (!cur.location && p.location) cur.location = p.location;
    for (const s of p.skills ?? []) if (!cur.skills.includes(s)) cur.skills.push(s);
  }
  return out;
}
