import { emptyData, validateData, type AppData } from "./domain";
export const STORAGE_KEY = "shihuo-workbench-v1";
export function loadData(storage: Pick<Storage, "getItem">): AppData {
  const raw = storage.getItem(STORAGE_KEY);
  return raw === null ? emptyData() : validateData(JSON.parse(raw));
}
export function persistData(
  storage: Pick<Storage, "setItem">,
  data: AppData,
): void {
  validateData(data);
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}
