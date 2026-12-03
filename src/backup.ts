import { validateData, safeUrl, type AppData } from "./domain";
import { STORAGE_KEY } from "./storage";
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
function check(data: unknown): AppData {
  const valid = validateData(data);
  if (valid.products.some((p) => p.sourceUrl && !safeUrl(p.sourceUrl)))
    throw Error("货源链接须为 http 或 https 地址");
  return valid;
}
export function readBackup(text: string): AppData {
  if (new Blob([text]).size > MAX_BACKUP_BYTES)
    throw Error("备份文件不能超过 10 MB");
  try {
    return check(JSON.parse(text.replace(/^\uFEFF/, "")));
  } catch (error) {
    throw Error(
      "无法恢复备份：文件损坏、版本不支持或记录校验失败。" +
        (error instanceof Error ? " " + error.message : ""),
    );
  }
}
export function writeBackup(data: AppData): string {
  const text = JSON.stringify(check(data), null, 2);
  if (new Blob([text]).size > MAX_BACKUP_BYTES)
    throw Error("记录超过 10 MB 备份上限，请先减少不必要的内容");
  return text;
}
function downloadText(text: string, filename: string, mime: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: mime + ";charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  try {
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
export function downloadBackup(data: AppData): void {
  downloadText(
    writeBackup(data),
    "shihuo-backup-" + new Date().toISOString().slice(0, 10) + ".json",
    "application/json",
  );
}
export function downloadOriginal(): void {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    throw Error("无法读取原始记录，请检查浏览器存储权限");
  }
  if (raw === null) throw Error("未找到可导出的原始存储记录");
  downloadText(raw, "shihuo-original-storage.txt", "text/plain");
}
