import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct } from "./domain";
import { persistData, loadData } from "./storage";
import { OrderImportPanel } from "./OrderImportPanel";
const product = () => ({
  ...createProduct({ name: "杯子", sourceUrl: "", notes: "" }),
  id: "p1",
  inventory: 10,
});
const csv =
  "订单编号,商品编号,数量,整单成交金额,下单日期\no1,p1,3,120.01,2026-12-01";
function upload(text = csv) {
  fireEvent.change(screen.getByLabelText("选择订单 CSV"), {
    target: { files: [new File([text], "订单.csv")] },
  });
}
it("上传先预览，确认后写入订单并保持库存，错误批次不部分写入", async () => {
  persistData(localStorage, { version: 1, products: [product()], orders: [] });
  render(
    <WorkspaceProvider>
      <OrderImportPanel />
    </WorkspaceProvider>,
  );
  upload();
  await screen.findByText("订单导入预览：1 行");
  expect(loadData(localStorage).orders).toHaveLength(0);
  fireEvent.click(screen.getByText("确认导入订单"));
  expect(loadData(localStorage).orders[0]).toMatchObject({
    id: "o1",
    quantity: 3,
    totalAmount: 12001,
    productName: "杯子",
  });
  expect(loadData(localStorage).products[0].inventory).toBe(10);
  upload(
    "商品编号,数量,整单成交金额,下单日期\np1,1,0,2026-12-01\np1,1,10,2026-02-30",
  );
  await screen.findByText("订单导入预览：2 行");
  expect(screen.getByRole("alert").textContent).toContain("第 3 行");
  expect((screen.getByText("确认导入订单") as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect(loadData(localStorage).orders).toHaveLength(1);
});
function ConcurrentChange() {
  const { data, commit } = useWorkspace();
  return (
    <button
      onClick={() =>
        commit({
          ...data,
          orders: [
            ...data.orders,
            {
              id: "o1",
              productId: "p1",
              productName: "杯子",
              quantity: 1,
              totalAmount: 0,
              date: "2026-12-01",
              status: "完成",
              notes: "",
            },
          ],
        })
      }
    >
      另一次录入
    </button>
  );
}
it("确认时发现新重复编号不覆盖已有订单", async () => {
  persistData(localStorage, { version: 1, products: [product()], orders: [] });
  render(
    <WorkspaceProvider>
      <OrderImportPanel />
      <ConcurrentChange />
    </WorkspaceProvider>,
  );
  upload();
  await screen.findByText("订单导入预览：1 行");
  fireEvent.click(screen.getByText("另一次录入"));
  fireEvent.click(screen.getByText("确认导入订单"));
  expect(loadData(localStorage).orders).toHaveLength(1);
  expect(loadData(localStorage).orders[0].totalAmount).toBe(0);
  expect(screen.getByText(/第 2 行/).textContent).toContain("重复");
});
it("保存失败保留预览，可取消且不导入", async () => {
  persistData(localStorage, { version: 1, products: [product()], orders: [] });
  render(
    <WorkspaceProvider>
      <OrderImportPanel />
    </WorkspaceProvider>,
  );
  upload();
  await screen.findByText("订单导入预览：1 行");
  const failure = vi
    .spyOn(Object.getPrototypeOf(localStorage), "setItem")
    .mockImplementation(() => {
      throw Error("空间不足");
    });
  fireEvent.click(screen.getByText("确认导入订单"));
  expect(loadData(localStorage).orders).toHaveLength(0);
  expect(screen.getByRole("alert").textContent).toContain("保存失败");
  failure.mockRestore();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByText("取消订单导入"));
  await waitFor(() =>
    expect(screen.queryByText("订单导入预览：1 行")).toBeNull(),
  );
  confirm.mockRestore();
});
