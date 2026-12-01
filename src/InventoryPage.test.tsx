import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct, emptyData } from "./domain";
import { persistData, loadData } from "./storage";
import { InventoryPage } from "./InventoryPage";
function Harness() {
  const { error, notice } = useWorkspace();
  return (
    <>
      <InventoryPage />
      <p role="status">{notice}</p>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
it("卖家区分未记录与零库存，修改后重开仍保留且订单不变", () => {
  const d = emptyData(),
    p = createProduct({ name: "通勤帆布包", sourceUrl: "", notes: "" });
  d.products = [p];
  d.orders = [
    {
      id: "order1",
      productId: p.id,
      productName: p.name,
      quantity: 2,
      totalAmount: 10000,
      date: "2026-12-01",
      status: "待发货",
      notes: "",
    },
  ];
  persistData(localStorage, d);
  const v = render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  expect(screen.getByText("未记录")).toBeTruthy();
  fireEvent.click(screen.getByText("修改库存"));
  fireEvent.change(screen.getByLabelText("库存数量"), {
    target: { value: "0" },
  });
  fireEvent.click(screen.getByText("保存库存"));
  expect(screen.getByText("缺货")).toBeTruthy();
  v.unmount();
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  expect(screen.getByText("缺货")).toBeTruthy();
  expect(loadData(localStorage).orders).toEqual(d.orders);
});
it("拒绝负数、小数及超大数量，允许清空为未记录", () => {
  const d = emptyData();
  d.products = [
    {
      ...createProduct({ name: "杯子", sourceUrl: "", notes: "" }),
      inventory: 10,
    },
  ];
  persistData(localStorage, d);
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("修改库存"));
  for (const value of ["-1", "1.5", "9007199254740992"]) {
    fireEvent.change(screen.getByLabelText("库存数量"), { target: { value } });
    fireEvent.click(screen.getByText("保存库存"));
    expect(screen.getByRole("alert").textContent).toContain("非负整数");
    expect(loadData(localStorage).products[0].inventory).toBe(10);
  }
  fireEvent.change(screen.getByLabelText("库存数量"), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByText("保存库存"));
  expect(screen.getByText("未记录")).toBeTruthy();
  expect(loadData(localStorage).products[0].inventory).toBeNull();
});
it("保存失败不显示成功或改变记录，取消编辑可保留草稿", () => {
  const d = emptyData();
  d.products = [createProduct({ name: "杯子", sourceUrl: "", notes: "" })];
  persistData(localStorage, d);
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("修改库存"));
  fireEvent.change(screen.getByLabelText("库存数量"), {
    target: { value: "10" },
  });
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByText("取消"));
  expect(screen.getByRole("dialog")).toBeTruthy();
  confirm.mockRestore();
  const save = vi
    .spyOn(Object.getPrototypeOf(localStorage), "setItem")
    .mockImplementation(() => {
      throw Error("空间不足");
    });
  fireEvent.click(screen.getByText("保存库存"));
  expect(screen.getByRole("alert").textContent).toContain("保存失败");
  expect(screen.getByRole("status").textContent).not.toContain("库存已保存");
  expect(loadData(localStorage).products[0].inventory).toBeNull();
  save.mockRestore();
});
