import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import App from "./App";

it("商品与订单从文件导入后，概览按整单金额汇总且库存不变", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "数据管理" }));
  fireEvent.change(screen.getByLabelText("选择商品 CSV"), {
    target: {
      files: [
        new File(
          ["商品编号,商品名称,库存数量\np-acceptance,验收包,10"],
          "商品.csv",
        ),
      ],
    },
  });
  await screen.findByText("商品导入预览：1 行");
  fireEvent.click(screen.getByRole("button", { name: "确认导入商品" }));
  fireEvent.change(screen.getByLabelText("选择订单 CSV"), {
    target: {
      files: [
        new File(
          [
            "商品编号,数量,整单成交金额,下单日期,订单状态\np-acceptance,3,120,2026-12-01,完成",
          ],
          "订单.csv",
        ),
      ],
    },
  });
  await screen.findByText("订单导入预览：1 行");
  fireEvent.click(screen.getByRole("button", { name: "确认导入订单" }));
  fireEvent.click(screen.getByRole("button", { name: "经营概览" }));
  expect(screen.getByLabelText("已完成成交额").textContent).toBe("¥120.00");
  fireEvent.click(screen.getByRole("button", { name: "库存管理" }));
  expect(screen.getByText("验收包")).toBeTruthy();
  expect(screen.getByText("10")).toBeTruthy();
});

it("同页多个预览的离开保护不会互相覆盖", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "数据管理" }));
  fireEvent.change(screen.getByLabelText("选择商品 CSV"), {
    target: { files: [new File(["商品名称\n未提交商品"], "商品.csv")] },
  });
  await screen.findByText("商品导入预览：1 行");
  fireEvent.change(screen.getByLabelText("选择备份文件"), {
    target: {
      files: [
        new File(['{"version":1,"products":[],"orders":[]}'], "备份.json"),
      ],
    },
  });
  await screen.findByText("恢复预览");
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(true)
    .mockReturnValueOnce(false);
  fireEvent.click(screen.getByRole("button", { name: "订单管理" }));
  expect(screen.getByRole("heading", { name: "数据管理" })).toBeTruthy();
  expect(screen.getByText("商品导入预览：1 行")).toBeTruthy();
  expect(screen.getByText("恢复预览")).toBeTruthy();
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "订单管理" }));
  expect(screen.queryByRole("heading", { name: "数据管理" })).toBeNull();
  expect(screen.queryByText("未提交商品")).toBeNull();
  confirm.mockRestore();
});
