import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import { moneyInput, parseMoney } from "./profit";
import { formatMoney, createProduct } from "./domain";
import { WorkspaceProvider } from "./context";
import { persistData } from "./storage";
import { ListingPage } from "./ListingPage";
import { OrdersPage } from "./OrdersPage";
import { ProductsPage } from "./ProductsPage";
it("大金额分值序列化保持最后一分", () => {
  expect(moneyInput(9007199254740001)).toBe("90071992547400.01");
  expect(formatMoney(9007199254740001)).toBe("¥90,071,992,547,400.01");
  expect(parseMoney("90071992547409.90")).toBe(9007199254740990);
});
it("上架售价保存并重新打开不改变分值", () => {
  const p = createProduct({ name: "包", sourceUrl: "", notes: "" });
  persistData(localStorage, { version: 1, products: [p], orders: [] });
  const view = render(
    <WorkspaceProvider>
      <ListingPage />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("售价（元）"), {
    target: { value: "90071992547400.01" },
  });
  fireEvent.click(screen.getByText("保存上架信息"));
  view.unmount();
  render(
    <WorkspaceProvider>
      <ListingPage />
    </WorkspaceProvider>,
  );
  expect((screen.getByLabelText("售价（元）") as HTMLInputElement).value).toBe(
    "90071992547400.01",
  );
});
it("订单金额保存后再编辑不改变分值", () => {
  const p = createProduct({ name: "包", sourceUrl: "", notes: "" });
  persistData(localStorage, { version: 1, products: [p], orders: [] });
  render(
    <WorkspaceProvider>
      <OrdersPage />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("新增订单"));
  fireEvent.change(screen.getByLabelText("商品"), { target: { value: p.id } });
  fireEvent.change(screen.getByLabelText("整单成交金额（元）"), {
    target: { value: "90071992547409.90" },
  });
  fireEvent.click(screen.getByText("保存订单"));
  fireEvent.click(screen.getByText("编辑"));
  expect(
    (screen.getByLabelText("整单成交金额（元）") as HTMLInputElement).value,
  ).toBe("90071992547409.90");
});
it("非法运费定位到输入框且修正为零后可保存", () => {
  render(
    <WorkspaceProvider>
      <ProductsPage />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("＋ 新增商品"));
  fireEvent.change(screen.getByLabelText("商品名称"), {
    target: { value: "错误定位" },
  });
  fireEvent.change(screen.getByLabelText("运费"), { target: { value: "-1" } });
  fireEvent.click(screen.getByText("保存商品"));
  expect(screen.getByRole("alert").textContent).toContain("运费");
  expect(document.activeElement).toBe(screen.getByLabelText("运费"));
  expect(screen.getByLabelText("运费").getAttribute("aria-invalid")).toBe(
    "true",
  );
  fireEvent.change(screen.getByLabelText("运费"), { target: { value: "0" } });
  fireEvent.click(screen.getByText("保存商品"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("负的小额利润仍保留整数位零", () => {
  expect(formatMoney(-29)).toBe("-¥0.29");
  expect(formatMoney(-129)).toBe("-¥1.29");
});
