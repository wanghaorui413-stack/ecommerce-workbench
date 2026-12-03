import { orderStatuses, type Order, type Product } from "./domain";
import { parseMoney } from "./profit";
import { readCsvTable, encodeCsv, type ImportPreview } from "./csv";
export const orderHeaders = [
  "订单编号",
  "商品编号",
  "数量",
  "整单成交金额",
  "下单日期",
  "订单状态",
  "备注",
] as const;
export function orderTemplate(productId = "请填写商品编号") {
  return encodeCsv([
    Array.from(orderHeaders),
    ["", productId, "1", "100.00", "2026-12-01", "待发货", "请替换此示例行"],
  ]);
}
export function previewOrderImport(
  text: string,
  products: Product[],
  existing: Order[],
): ImportPreview<Order> {
  const { headers, rows } = readCsvTable(text, orderHeaders, [
    "商品编号",
    "数量",
    "整单成交金额",
    "下单日期",
  ]);
  const result: ImportPreview<Order> = {
    records: [],
    errors: [],
    rowCount: rows.length,
    generatedIds: 0,
  };
  const ids = new Set(existing.map((o) => o.id));
  const productMap = new Map(products.map((p) => [p.id, p]));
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
      const product = productMap.get(data["商品编号"]);
      if (!product) throw Error("商品编号未找到，请先录入对应商品");
      const quantity = Number(data["数量"]);
      if (
        !/^\d+$/.test(data["数量"]) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      )
        throw Error("数量须为正整数");
      let amount: number | null;
      try {
        amount = parseMoney(data["整单成交金额"]);
      } catch {
        throw Error("整单成交金额须为非负金额，最多两位小数");
      }
      if (amount === null) throw Error("整单成交金额不能为空");
      const date = data["下单日期"];
      const parsed = new Date(date + "T00:00:00Z");
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date
      )
        throw Error("下单日期无效，请使用年-月-日格式");
      const status = (data["订单状态"] || "待发货") as Order["status"];
      if (!orderStatuses.includes(status)) throw Error("订单状态无效");
      const id = data["订单编号"] || crypto.randomUUID();
      if (ids.has(id)) throw Error("订单编号与文件或现有记录重复");
      ids.add(id);
      if (!data["订单编号"]) result.generatedIds++;
      result.records.push({
        id,
        productId: product.id,
        productName: product.name,
        quantity,
        totalAmount: amount,
        date,
        status,
        notes: data["备注"] ?? "",
      });
    } catch (error) {
      result.errors.push({
        row,
        message: error instanceof Error ? error.message : "记录无效",
      });
    }
  });
  return result;
}
