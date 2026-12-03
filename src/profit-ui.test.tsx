import { render, screen, fireEvent, within } from "@testing-library/react";
import { it, expect } from "vitest";
import App from "./App";
it("卖家填写售价和成本后看到预计利润，并可搜索商品", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "选品库" }));
  fireEvent.click(screen.getByText("＋ 新增商品"));
  for (const [label, value] of [
    ["商品名称", "测试帆布袋"],
    ["预计售价", "100"],
    ["进货价", "40"],
    ["运费", "8"],
    ["包装费", "2"],
    ["平台费用", "5"],
    ["推广费用", "10"],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByText("保存商品"));
  expect(screen.getByText("预计利润 ¥35.00")).toBeTruthy();
  expect(screen.getByText("预计利润率 35.0%")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("搜索商品"), {
    target: { value: "不存在" },
  });
  expect(screen.queryByText("测试帆布袋")).toBeNull();
  fireEvent.change(screen.getByLabelText("搜索商品"), {
    target: { value: "帆布" },
  });
  expect(screen.getByText("测试帆布袋")).toBeTruthy();
  fireEvent.click(screen.getByText("编辑"));
  fireEvent.change(screen.getByLabelText("运费"), { target: { value: "" } });
  fireEvent.click(screen.getByText("保存商品"));
  expect(screen.getByText("暂估利润 ¥43.00")).toBeTruthy();
  expect(screen.getByText("成本待补充：运费")).toBeTruthy();
});
