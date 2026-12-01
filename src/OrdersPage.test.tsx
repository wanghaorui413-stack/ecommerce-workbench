import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct } from "./domain";
import { persistData } from "./storage";
import { OrdersPage } from "./OrdersPage";

it("卖家可录入整单金额并跟进完成和退款，刷新后记录保留", () => {
  const product = {
    ...createProduct({ name: "帆布袋", sourceUrl: "", notes: "" }),
    inventory: 10,
  };
  persistData(localStorage, { version: 1, products: [product], orders: [] });
  const view = render(
    <WorkspaceProvider>
      <OrdersPage />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("新增订单"));
  fireEvent.change(screen.getByLabelText("商品"), {
    target: { value: product.id },
  });
  fireEvent.change(screen.getByLabelText("数量"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("整单成交金额（元）"), {
    target: { value: "120" },
  });
  fireEvent.click(screen.getByText("保存订单"));
  expect(screen.getByText("¥120.00")).toBeTruthy();
  fireEvent.click(screen.getByText("编辑"));
  fireEvent.change(screen.getByLabelText("订单状态"), {
    target: { value: "完成" },
  });
  fireEvent.click(screen.getByText("保存订单"));
  expect(screen.getByText("完成", { selector: "span" })).toBeTruthy();
  view.unmount();
  render(
    <WorkspaceProvider>
      <OrdersPage />
    </WorkspaceProvider>,
  );
  expect(screen.getByText("帆布袋")).toBeTruthy();
  fireEvent.click(screen.getByText("编辑"));
  fireEvent.change(screen.getByLabelText("订单状态"), {
    target: { value: "退款" },
  });
  fireEvent.click(screen.getByText("保存订单"));
  expect(screen.getByText("退款", { selector: "span" })).toBeTruthy();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByText("删除"));
  expect(screen.queryByText("帆布袋")).toBeNull();
  vi.restoreAllMocks();
});

it("拒绝非法数量、精度及日期，并保留可修正的输入", () => {
  const product = createProduct({ name: "杯子", sourceUrl: "", notes: "" });
  persistData(localStorage, { version: 1, products: [product], orders: [] });
  render(
    <WorkspaceProvider>
      <OrdersPage />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("新增订单"));
  fireEvent.change(screen.getByLabelText("商品"), {
    target: { value: product.id },
  });
  fireEvent.change(screen.getByLabelText("数量"), { target: { value: "1.5" } });
  fireEvent.change(screen.getByLabelText("整单成交金额（元）"), {
    target: { value: "3.999" },
  });
  fireEvent.change(screen.getByLabelText("下单日期"), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByText("保存订单"));
  expect(screen.getByText("数量须为正整数")).toBeTruthy();
  expect(screen.getByText("金额须为非负数，最多两位小数")).toBeTruthy();
  expect(screen.getByText("请填写有效日期")).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
});

function WorkspaceChecks() {
  const { data, commit } = useWorkspace();
  return (
    <>
      <button
        onClick={() =>
          commit({
            ...data,
            products: data.products.map((p) => ({
              ...p,
              name: "新名称",
              price: 99999,
            })),
          })
        }
      >
        修改商品名称价格
      </button>
      <output aria-label="当前库存">{data.products[0]?.inventory}</output>
    </>
  );
}
it("历史订单保持名称快照及金额，订单操作不扣库存", () => {
  const product = {
    ...createProduct({ name: "旧名称", sourceUrl: "", notes: "" }),
    inventory: 10,
  };
  persistData(localStorage, {
    version: 1,
    products: [product],
    orders: [
      {
        id: "order-1",
        productId: product.id,
        productName: "旧名称",
        quantity: 3,
        totalAmount: 12000,
        date: "2026-12-01",
        status: "待发货",
        notes: "",
      },
    ],
  });
  render(
    <WorkspaceProvider>
      <OrdersPage />
      <WorkspaceChecks />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("修改商品名称价格"));
  expect(screen.getByRole("heading", { name: "旧名称" })).toBeTruthy();
  fireEvent.click(screen.getByText("编辑"));
  fireEvent.change(screen.getByLabelText("订单状态"), {
    target: { value: "已发货" },
  });
  fireEvent.click(screen.getByText("保存订单"));
  expect(screen.getByRole("heading", { name: "旧名称" })).toBeTruthy();
  expect(screen.getByText("¥120.00")).toBeTruthy();
  expect(screen.getByLabelText("当前库存").textContent).toBe("10");
});

it("未保存订单的离开提醒可取消", () => {
  const product = createProduct({ name: "杯子", sourceUrl: "", notes: "" });
  persistData(localStorage, { version: 1, products: [product], orders: [] });
  render(
    <WorkspaceProvider>
      <OrdersPage />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("新增订单"));
  fireEvent.change(screen.getByLabelText("整单成交金额（元）"), {
    target: { value: "20" },
  });
  vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByText("取消"));
  expect(screen.getByRole("dialog")).toBeTruthy();
  vi.mocked(window.confirm).mockReturnValue(true);
  fireEvent.click(screen.getByText("取消"));
  expect(screen.queryByRole("dialog")).toBeNull();
  vi.restoreAllMocks();
});
