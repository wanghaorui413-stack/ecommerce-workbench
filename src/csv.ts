export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  if (!text.trim()) throw Error("文件为空");
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false,
    closed = false;
  const pushCell = () => {
    row.push(cell);
    cell = "";
    closed = false;
  };
  const pushRow = () => {
    pushCell();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else cell += c;
      continue;
    }
    if (c === ",") {
      pushCell();
      continue;
    }
    if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      pushRow();
      continue;
    }
    if (closed) throw Error(`第 ${rows.length + 1} 条记录：引号后存在非法字符`);
    if (c === '"') {
      if (cell !== "")
        throw Error(`第 ${rows.length + 1} 条记录：引号必须位于字段开头`);
      quoted = true;
      continue;
    }
    cell += c;
  }
  if (quoted) throw Error("CSV 引号未闭合");
  if (cell !== "" || closed || row.length) pushRow();
  return rows;
}
export function encodeCsv(rows: string[][]): string {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((cell) =>
            /[",\r\n]/.test(cell)
              ? '"' + cell.replaceAll('"', '""') + '"'
              : cell,
          )
          .join(","),
      )
      .join("\r\n") +
    "\r\n"
  );
}
export interface ImportError {
  row: number;
  message: string;
}
export interface ImportPreview<T> {
  records: T[];
  errors: ImportError[];
  rowCount: number;
  generatedIds: number;
}
export function readCsvTable(
  text: string,
  allowed: readonly string[],
  required: readonly string[],
) {
  const rows = parseCsv(text),
    headers = rows.shift()!.map((s) => s.trim());
  if (
    headers.some((h) => !h || !allowed.includes(h)) ||
    new Set(headers).size !== headers.length
  )
    throw Error("表头为空、重复或包含不支持的列，请使用模板");
  if (required.some((h) => !headers.includes(h)))
    throw Error(
      "缺少必需表头：" +
        required.filter((h) => !headers.includes(h)).join("、"),
    );
  if (!rows.length) throw Error("文件没有可导入的数据行");
  return { headers, rows };
}
export function downloadText(
  name: string,
  text: string,
  type = "text/csv;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export function readCsvFile(file: File): Promise<string> {
  if (!/\.csv$/i.test(file.name))
    return Promise.reject(Error("请选择 UTF-8 编码的 .csv 文件"));
  if (!file.size) return Promise.reject(Error("文件为空"));
  if (file.size > MAX_IMPORT_BYTES)
    return Promise.reject(Error("文件超过 2 MB，请拆分后导入"));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("文件读取失败"));
    reader.onload = () => {
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(
          reader.result as ArrayBuffer,
        );
        if (text.includes("\0")) throw Error("invalid encoding");
        resolve(text);
      } catch {
        reject(Error("文件编码无效，请另存为 UTF-8 CSV"));
      }
    };
    reader.readAsArrayBuffer(file);
  });
}
