import { it, expect } from "vitest";
import { previewProductImport } from "./productImport";
import { createProduct } from "./domain";
it("保留零与未知成本，并检查重复编号和非法库存", () => {
  const result = previewProductImport(
    "商品编号,商品名称,预计售价,运费,库存数量\na,杯子,1.29,0,0\nb,包,10,,\na,重复,1,,\nc,错库存,,,-1",
    [],
  );
  expect(result.records[0]).toMatchObject({
    id: "a",
    price: 129,
    costs: { shipping: 0 },
    inventory: 0,
  });
  expect(result.records[1]).toMatchObject({
    costs: { shipping: null },
    inventory: null,
  });
  expect(result.errors.map((e) => e.row)).toEqual([4, 5]);
  const existing = createProduct({ name: "已有", sourceUrl: "", notes: "" });
  existing.id = "a";
  expect(
    previewProductImport("商品编号,商品名称\na,杯子", [existing]).errors[0]
      .message,
  ).toContain("重复");
});
it("逐行指出非法名称、状态、金额和链接", () => {
  for (const csv of [
    '商品名称\n""',
    "商品名称,商品状态\n杯子,未知",
    "商品名称,进货价\n杯子,1.111",
    "商品名称,货源链接\n杯子,javascript:alert(1)",
    "商品名称,图片链接\n杯子,file:///private",
  ])
    expect(previewProductImport(csv, []).errors).toHaveLength(1);
});
