import path from "node:path";
import { readFile, writeFile, mkdir } from "node:fs/promises";

/** 파일을 UTF-8로 읽는다. 없으면 null, 앞의 BOM은 제거. */
export async function readText(file) {
  try {
    const text = await readFile(file, "utf8");
    return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  } catch (err) {
    if (err?.code === "ENOENT") return null;
    throw err;
  }
}

export async function readJSON(file, fallback) {
  const text = await readText(file);
  return text === null ? fallback : JSON.parse(text);
}

export async function writeText(file, text) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text, "utf8");
}

export async function writeJSON(file, value) {
  await writeText(file, JSON.stringify(value, null, 2) + "\n");
}
