import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import App from "./App";
it("用户可录入、编辑、刷新读取并删除商品", () => {
  const view = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "选品库" }));
  fireEvent.click(screen.getByText("＋ 新增商品"));
  fireEvent.change(screen.getByLabelText("商品名称"), {
    target: { value: "帆布袋" },
  });
  fireEvent.click(screen.getByText("保存商品"));
  expect(screen.getByText("帆布袋")).toBeTruthy();
  view.unmount();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "选品库" }));
  expect(screen.getByText("帆布袋")).toBeTruthy();
  fireEvent.click(screen.getByText("编辑"));
  fireEvent.change(screen.getByLabelText("商品名称"), {
    target: { value: "通勤帆布袋" },
  });
  fireEvent.click(screen.getByText("保存商品"));
  expect(screen.getByText("通勤帆布袋")).toBeTruthy();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByText("删除"));
  expect(screen.queryByText("通勤帆布袋")).toBeNull();
  vi.restoreAllMocks();
});
it("演示商品不写入真实经营记录", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "选品库" }));
  fireEvent.click(screen.getByText("体验示例"));
  expect(screen.getByText("极简帆布托特包")).toBeTruthy();
  fireEvent.click(screen.getByText("退出演示"));
  expect(screen.queryByText("极简帆布托特包")).toBeNull();
});

it("确认切换演示后丢弃真实商品的未保存表单", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "选品库" }));
  fireEvent.click(screen.getByText("＋ 新增商品"));
  fireEvent.change(screen.getByLabelText("商品名称"), {
    target: { value: "真实商品" },
  });
  fireEvent.click(screen.getByText("保存商品"));
  fireEvent.click(screen.getByText("编辑"));
  fireEvent.change(screen.getByLabelText("商品名称"), {
    target: { value: "未保存草稿" },
  });
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByText("体验示例"));
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByText("退出演示"));
  expect(screen.getByText("真实商品")).toBeTruthy();
  expect(screen.queryByText("未保存草稿")).toBeNull();
  vi.restoreAllMocks();
});
