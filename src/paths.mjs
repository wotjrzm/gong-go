import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DATA_DIR = path.join(ROOT, "data");
export const RESULTS_DIR = path.join(DATA_DIR, "결과");
export const RUN_DIR = path.join(DATA_DIR, ".run");
export const CONDITIONS_PATH = path.join(DATA_DIR, "조건.json");
export const RECORD_PATH = path.join(DATA_DIR, "기록.json");
