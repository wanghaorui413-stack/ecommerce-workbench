import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct } from "./domain";
import { persistData } from "./storage";
import { ListingPage } from "./ListingPage";
function Harness() {
  const { notice } = useWorkspace();
  return (
    <>
      <ListingPage />
      <p role="status">{notice}</p>
    </>
  );
}
it("保存上架文案、售价和状态，重新打开仍保留", () => {
  const product = createProduct({
    name: "帆布袋",
    sourceUrl: "https://example.com",
    notes: "",
  });
  persistData(window.localStorage, {
    version: 1,
    products: [product],
    orders: [],
  });
  const view = render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("上架标题"), {
    target: { value: "日常通勤帆布袋" },
  });
  fireEvent.change(screen.getByLabelText("商品卖点"), {
    target: { value: "轻便耐用" },
  });
  fireEvent.change(screen.getByLabelText("售价（元）"), {
    target: { value: "59.90" },
  });
  fireEvent.change(screen.getByLabelText("商品状态"), {
    target: { value: "已上架" },
  });
  fireEvent.click(screen.getByText("保存上架信息"));
  expect(screen.getByRole("status").textContent).toBe("上架信息已保存");
  view.unmount();
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  expect((screen.getByLabelText("上架标题") as HTMLInputElement).value).toBe(
    "日常通勤帆布袋",
  );
  expect((screen.getByLabelText("售价（元）") as HTMLInputElement).value).toBe(
    "59.90",
  );
});
it("拒绝不安全图片链接并提示错误，允许移除图片", () => {
  const product = createProduct({ name: "杯子", sourceUrl: "", notes: "" });
  persistData(window.localStorage, {
    version: 1,
    products: [product],
    orders: [],
  });
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("添加图片链接"));
  fireEvent.change(screen.getByLabelText("图片链接 1"), {
    target: { value: "javascript:alert(1)" },
  });
  fireEvent.click(screen.getByText("保存上架信息"));
  expect(screen.getByRole("alert").textContent).toContain("http");
  fireEvent.click(screen.getByLabelText("移除图片 1"));
  expect(screen.queryByLabelText("图片链接 1")).toBeNull();
});
it("切换商品前可取消放弃未保存修改", () => {
  const products = ["杯子", "帆布袋"].map((name) =>
    createProduct({ name, sourceUrl: "", notes: "" }),
  );
  persistData(window.localStorage, { version: 1, products, orders: [] });
  render(
    <WorkspaceProvider>
      <Harness />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("上架标题"), {
    target: { value: "未保存标题" },
  });
  vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: /帆布袋/ }));
  expect((screen.getByLabelText("上架标题") as HTMLInputElement).value).toBe(
    "未保存标题",
  );
  vi.restoreAllMocks();
});
