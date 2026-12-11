// .\gong-go.ps1 fetch — 저장된 조건으로 수집해 결과 md를 만든다. ego 런타임 전용(taskSpace 전역).
import { CONDITIONS_PATH, RESULTS_DIR, RECORD_PATH } from "./paths.mjs";
import { readJSON } from "./io.mjs";
import { todayKST } from "./dates.mjs";
import { runPipeline } from "./pipeline.mjs";
import { collectWanted } from "./collectors/wanted.mjs";
import { collectSaramin } from "./collectors/saramin.mjs";

const conditions = await readJSON(CONDITIONS_PATH, null);
if (!conditions) {
  console.log("조건.json이 없습니다. /gong-go로 설정하세요.");
  process.exitCode = 2;
} else {
  const today = todayKST();
  const maxPerSite = conditions.maxPerSite ?? 100;
  const task = await taskSpace(`gong-go fetch ${today}`);
  try {
    const collectors = [];
    if (conditions.sites?.wanted)
      collectors.push({ site: "wanted", label: "원티드", collect: () => collectWanted(task, conditions.sites.wanted, { maxPerSite }) });
    if (conditions.sites?.saramin)
      collectors.push({
        site: "saramin",
        label: "사람인",
        collect: () => collectSaramin(task, conditions.sites.saramin, { maxPerSite, today }),
      });
    const result = await runPipeline({ conditions, collectors, resultsDir: RESULTS_DIR, recordPath: RECORD_PATH, today });
    console.log(result.summary);
    if (result.allFailed) process.exitCode = 1;
  } finally {
    await task.finish({ keep: [] });
  }
}
