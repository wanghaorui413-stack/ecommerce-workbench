import { describe, it, expect } from "vitest";
import { emptyData, createProduct } from "./domain";
import { loadData, persistData } from "./storage";
describe("经营记录保存", () => {
  it("商品保存后可重新读取，编号保持不变", () => {
    const data = emptyData();
    data.products.push(
      createProduct({ name: "帆布袋", sourceUrl: "", notes: "试售" }),
    );
    persistData(localStorage, data);
    expect(loadData(localStorage).products[0]).toEqual(data.products[0]);
  });
  it("损坏数据不会被当作空工作区读取", () => {
    localStorage.setItem("shihuo-workbench-v1", "broken");
    expect(() => loadData(localStorage)).toThrow();
    expect(localStorage.getItem("shihuo-workbench-v1")).toBe("broken");
  });
  it("保存失败向调用方报告错误", () => {
    expect(() =>
      persistData(
        {
          setItem() {
            throw Error("空间不足");
          },
        },
        emptyData(),
      ),
    ).toThrow("空间不足");
  });
});
