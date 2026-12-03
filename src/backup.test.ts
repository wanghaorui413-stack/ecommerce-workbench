import { expect, it } from "vitest";
import { createProduct } from "./domain";
import { readBackup, writeBackup } from "./backup";
it("备份恢复保留商品、订单、库存与整数分金额", () => {
  const product = {
    ...createProduct({ name: "帆布袋", sourceUrl: "", notes: "" }),
    inventory: 10,
    price: 10000,
  };
  const data = {
    version: 1 as const,
    products: [product],
    orders: [
      {
        id: "o1",
        productId: product.id,
        productName: "帆布袋",
        quantity: 3,
        totalAmount: 12000,
        date: "2026-12-01",
        status: "完成" as const,
        notes: "",
      },
    ],
  };
  expect(readBackup(writeBackup(data))).toEqual(data);
});

it("拒绝版本、重复编号、断裂关联、非法日期及金额", () => {
  const p = createProduct({ name: "杯子", sourceUrl: "", notes: "" });
  for (const value of [
    { version: 2, products: [], orders: [] },
    { version: 1, products: [p, p], orders: [] },
    { version: 1, products: [{ ...p, price: -1 }], orders: [] },
    {
      version: 1,
      products: [p],
      orders: [
        {
          id: "o",
          productId: "missing",
          productName: "杯子",
          quantity: 1,
          totalAmount: 100,
          date: "2026-12-01",
          status: "完成",
          notes: "",
        },
      ],
    },
    {
      version: 1,
      products: [p],
      orders: [
        {
          id: "o",
          productId: p.id,
          productName: "杯子",
          quantity: 1,
          totalAmount: 100,
          date: "2026-02-30",
          status: "完成",
          notes: "",
        },
      ],
    },
  ])
    expect(() => readBackup(JSON.stringify(value))).toThrow();
  expect(() => readBackup("{broken")).toThrow();
});
