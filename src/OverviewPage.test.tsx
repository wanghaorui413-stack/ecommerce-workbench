import { expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct, type Order } from "./domain";
import { persistData } from "./storage";
import { OverviewPage } from "./OverviewPage";
function Harness() {
  const { page, filter } = useWorkspace();
  return (
    <>
      <OverviewPage />
      <output aria-label="跳转目标">
        {page}:{filter}
      </output>
    </>
  );
}
it("完成成交额只计算整单金额，退款单列，待办可跳转", () => {
  const product = createProduct({ name: "帆布袋", sourceUrl: "", notes: "" });
  product.status = "准备上架";
  const order: Order = {
    id: "o1",
    productId: product.id,
    productName: product.name,
    quantity: 3,
    totalAmount: 12000,
    date: "2026-12-01",
    status: "完成",
    notes: "",
  };
  persistData(window.localStorage, {
    version: 1,
    products: [product],
    orders: [
      order,
      { ...order, id: "o2", totalAmount: 5900, status: "退款" },
      { ...order, id: "o3", status: "待发货" },
    ],
  });
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  expect(screen.getByLabelText("已完成成交额").textContent).toBe("¥120.00");
  expect(screen.getByLabelText("退款记录金额").textContent).toBe("¥59.00");
  fireEvent.click(screen.getByRole("button", { name: /待发货订单/ }));
  expect(screen.getByLabelText("跳转目标").textContent).toBe("orders:待发货");
  fireEvent.click(screen.getByRole("button", { name: /准备上架商品/ }));
  expect(screen.getByLabelText("跳转目标").textContent).toBe(
    "listing:准备上架",
  );
});
it("空工作区提供可操作选品入口，没有虚构成交", () => {
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  expect(screen.getByLabelText("已完成成交额").textContent).toBe("¥0.00");
  fireEvent.click(screen.getByRole("button", { name: "添加第一个候选商品" }));
  expect(screen.getByLabelText("跳转目标").textContent).toBe("products:");
});
