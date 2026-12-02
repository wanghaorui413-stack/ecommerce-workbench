import { it, expect } from "vitest";
import { parseCsv, encodeCsv, readCsvFile } from "./csv";
it("解析中文、引号、逗号、BOM和多行单元格", () => {
  expect(parseCsv('\uFEFF名称,备注\r\n"杯,子","第一行\n第二行"\r\n')).toEqual([
    ["名称", "备注"],
    ["杯,子", "第一行\n第二行"],
  ]);
  expect(
    parseCsv(
      encodeCsv([
        ["名称", "备注"],
        ["杯子", '他说"好"'],
      ]),
    )[1][1],
  ).toBe('他说"好"');
});
it("拒绝非CSV、空文件、过大文件和损坏编码", async () => {
  await expect(readCsvFile(new File(["x"], "x.xlsx"))).rejects.toThrow(".csv");
  await expect(readCsvFile(new File([], "x.csv"))).rejects.toThrow("为空");
  await expect(
    readCsvFile(new File([new Uint8Array(2 * 1024 * 1024 + 1)], "x.csv")),
  ).rejects.toThrow("2 MB");
  await expect(
    readCsvFile(new File([new Uint8Array([255, 254, 255])], "x.csv")),
  ).rejects.toThrow("编码");
});
it("拒绝引号边界错误和空文件", () => {
  for (const text of ['名称\n"未闭合', '名称\n"合法"x', '名称\nabc"def', ""])
    expect(() => parseCsv(text)).toThrow();
});
