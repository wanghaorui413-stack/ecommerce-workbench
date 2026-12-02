import { expect, it } from "vitest";
import { createProduct } from "./domain";
import { previewOrderImport } from "./orderImport";
it("按商品编号关联并以整数分保存整单金额，0为有效成交金额", () => {
  const p = {
    ...createProduct({ name: "杯子", sourceUrl: "", notes: "" }),
    id: "p1",
    inventory: 10,
  };
  const preview = previewOrderImport(
    "商品编号,数量,整单成交金额,下单日期\np1,3,120.01,2024-02-29\np1,1,0,2026-12-01",
    [p],
    [],
  );
  expect(preview.errors).toEqual([]);
  expect(preview.records[0]).toMatchObject({
    productId: "p1",
    productName: "杯子",
    quantity: 3,
    totalAmount: 12001,
    status: "待发货",
  });
  expect(preview.records[1].totalAmount).toBe(0);
  expect(preview.generatedIds).toBe(2);
});

it("逐行标记关联、数量、金额、日期、状态和重复错误", () => {
  const p = {
    ...createProduct({ name: "杯子", sourceUrl: "", notes: "" }),
    id: "p",
  };
  const rows = [
    "x,missing,1,10,2026-12-01,完成",
    "x,p,0,10,2026-12-01,完成",
    "x,p,1,1.999,2026-12-01,完成",
    "x,p,1,,2026-12-01,完成",
    "x,p,1,10,2026-02-30,完成",
    "x,p,1,10,2026-12-01,未知",
    "same,p,1,10,2026-12-01,完成",
    "same,p,1,10,2026-12-01,完成",
  ];
  const preview = previewOrderImport(
    "订单编号,商品编号,数量,整单成交金额,下单日期,订单状态\n" + rows.join("\n"),
    [p],
    [],
  );
  expect(preview.errors.map((e) => e.row)).toEqual([2, 3, 4, 5, 6, 7, 9]);
  expect(preview.records).toHaveLength(1);
  expect(
    previewOrderImport(
      "订单编号,商品编号,数量,整单成交金额,下单日期\nsame,p,1,0,2026-12-01",
      [p],
      preview.records,
    ).errors[0].message,
  ).toContain("重复");
});
