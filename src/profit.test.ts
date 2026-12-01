import { it, expect } from "vitest";
import { estimateProfit, parseMoney, selectProducts } from "./profit";
import { createProduct } from "./domain";
it("按规格算出35元预计利润和35%利润率", () => {
  const p = createProduct({ name: "测试", sourceUrl: "", notes: "" });
  p.price = 10000;
  p.costs = {
    purchase: 4000,
    shipping: 800,
    packaging: 200,
    platform: 500,
    promotion: 1000,
  };
  expect(estimateProfit(p)).toEqual({
    amount: 3500,
    margin: 35,
    complete: true,
    missing: [],
  });
});
it("金额转换精确区分空白、零及两位小数，并拒绝非法值", () => {
  expect(parseMoney("")).toBeNull();
  expect(parseMoney("0")).toBe(0);
  expect(parseMoney("0.29")).toBe(29);
  for (const n of ["-1", "1.234", "NaN", "1e3", "90071992547409999"])
    expect(() => parseMoney(n)).toThrow();
});
it("未知成本标记暂估，缺少售价不生成数值，零售价无利润率，负利润保留", () => {
  const p = createProduct({ name: "测试", sourceUrl: "", notes: "" });
  expect(estimateProfit(p).amount).toBeNull();
  p.price = 100;
  expect(estimateProfit(p)).toMatchObject({
    amount: 100,
    complete: false,
    margin: null,
  });
  p.costs = {
    purchase: 200,
    shipping: 0,
    packaging: 0,
    platform: 0,
    promotion: 0,
  };
  p.price = 0;
  expect(estimateProfit(p)).toMatchObject({
    amount: -200,
    complete: true,
    margin: null,
  });
});
it("完整利润排序将不完整估算独立放末尾，搜索和状态过滤有效", () => {
  const a = createProduct({ name: "完整亏损", sourceUrl: "", notes: "" }),
    b = createProduct({ name: "不完整", sourceUrl: "", notes: "" });
  a.price = 100;
  a.costs = {
    purchase: 200,
    shipping: 0,
    packaging: 0,
    platform: 0,
    promotion: 0,
  };
  b.price = 99999;
  expect(
    selectProducts([b, a], "", "", "profit-desc").map((p) => p.name),
  ).toEqual(["完整亏损", "不完整"]);
  expect(selectProducts([b, a], "亏损", "待评估", "default")).toEqual([a]);
});
