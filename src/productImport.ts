import {
  createProduct,
  costKeys,
  productStatuses,
  safeUrl,
  type Product,
  type ProductStatus,
} from "./domain";
import { parseMoney, costLabels } from "./profit";
import { readCsvTable, encodeCsv, type ImportPreview } from "./csv";
export const productHeaders = [
  "商品编号",
  "商品名称",
  "货源链接",
  "备注",
  "商品状态",
  "预计售价",
  "进货价",
  "运费",
  "包装费",
  "平台费用",
  "推广费用",
  "上架标题",
  "商品卖点",
  "图片链接",
  "库存数量",
] as const;
export const productTemplate = () =>
  encodeCsv([
    Array.from(productHeaders),
    ["", "示例商品", "", "", "待评估", "", "", "", "", "", "", "", "", "", ""],
  ]);
export function previewProductImport(
  text: string,
  existing: Product[],
): ImportPreview<Product> {
  const { headers, rows } = readCsvTable(text, productHeaders, ["商品名称"]);
  const result: ImportPreview<Product> = {
    records: [],
    errors: [],
    rowCount: rows.length,
    generatedIds: 0,
  };
  const ids = new Set(existing.map((p) => p.id));
  rows.forEach((cells, index) => {
    const row = index + 2;
    if (cells.length !== headers.length) {
      result.errors.push({ row, message: "列数与表头不一致" });
      return;
    }
    const data = Object.fromEntries(
      headers.map((h, i) => [h, cells[i].trim()]),
    );
    try {
      if (!data["商品名称"]) throw Error("商品名称不能为空");
      const p = createProduct({
        name: data["商品名称"],
        sourceUrl: data["货源链接"] ?? "",
        notes: data["备注"] ?? "",
      });
      if (data["商品编号"]) p.id = data["商品编号"];
      else result.generatedIds++;
      if (ids.has(p.id)) throw Error("商品编号与文件或现有记录重复");
      ids.add(p.id);
      if (p.sourceUrl && !safeUrl(p.sourceUrl))
        throw Error("货源链接须为 http 或 https 地址");
      p.status = (data["商品状态"] || "待评估") as ProductStatus;
      if (!productStatuses.includes(p.status)) throw Error("商品状态无效");
      try {
        p.price = parseMoney(data["预计售价"] ?? "");
      } catch {
        throw Error("预计售价格式无效，须为非负金额且最多两位小数");
      }
      for (const k of costKeys) {
        try {
          p.costs[k] = parseMoney(data[costLabels[k]] ?? "");
        } catch {
          throw Error(costLabels[k] + "格式无效，须为非负金额且最多两位小数");
        }
      }
      p.title = data["上架标题"] ?? "";
      p.sellingPoints = data["商品卖点"] ?? "";
      p.imageUrls = (data["图片链接"] ?? "")
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (p.imageUrls.some((u) => !safeUrl(u)))
        throw Error(
          "图片链接须为 http 或 https 地址，多张图片以单元格内换行分隔",
        );
      const count = data["库存数量"] ?? "";
      if (count && !/^\d+$/.test(count)) throw Error("库存须为非负整数");
      p.inventory = count ? Number(count) : null;
      if (p.inventory !== null && !Number.isSafeInteger(p.inventory))
        throw Error("库存数量过大");
      result.records.push(p);
    } catch (e) {
      result.errors.push({
        row,
        message: e instanceof Error ? e.message : "记录无效",
      });
    }
  });
  return result;
}
