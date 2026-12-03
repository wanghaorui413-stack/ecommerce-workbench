import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { ProductImportPanel } from "./ProductImportPanel";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct } from "./domain";
import { loadData } from "./storage";
it("文件上传先预览后确认，错误批次不写入", async () => {
  render(
    <WorkspaceProvider>
      <ProductImportPanel />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("选择商品 CSV"), {
    target: {
      files: [new File(["商品名称\n杯子"], "商品.csv", { type: "text/csv" })],
    },
  });
  await waitFor(() =>
    expect(screen.getByText("商品导入预览：1 行")).toBeTruthy(),
  );
  expect(loadData(localStorage).products).toHaveLength(0);
  fireEvent.click(screen.getByText("确认导入商品"));
  expect(loadData(localStorage).products[0].name).toBe("杯子");
  fireEvent.change(screen.getByLabelText("选择商品 CSV"), {
    target: {
      files: [new File(["商品名称,预计售价\n包,10\n错,-1"], "错误.csv")],
    },
  });
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain("第 3 行"),
  );
  expect((screen.getByText("确认导入商品") as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect(loadData(localStorage).products).toHaveLength(1);
});
function ConcurrentChange() {
  const { data, commit } = useWorkspace();
  return (
    <button
      onClick={() =>
        commit({
          ...data,
          products: [
            ...data.products,
            {
              ...createProduct({
                name: "其他操作新增",
                sourceUrl: "",
                notes: "",
              }),
              id: "fixed",
            },
          ],
        })
      }
    >
      模拟其他修改
    </button>
  );
}
it("确认时重新校验当前记录，预览后产生的重复编号不会覆盖已有记录", async () => {
  render(
    <WorkspaceProvider>
      <ProductImportPanel />
      <ConcurrentChange />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("选择商品 CSV"), {
    target: {
      files: [new File(["商品编号,商品名称\nfixed,待导入"], "商品.csv")],
    },
  });
  await screen.findByText("商品导入预览：1 行");
  fireEvent.click(screen.getByText("模拟其他修改"));
  fireEvent.click(screen.getByText("确认导入商品"));
  expect(loadData(localStorage).products.map((p) => p.name)).toEqual([
    "其他操作新增",
  ]);
  expect(screen.getByText(/第 2 行/).textContent).toContain("重复");
});
it("存储失败保留预览且没有导入，取消预览需要确认", async () => {
  render(
    <WorkspaceProvider>
      <ProductImportPanel />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("选择商品 CSV"), {
    target: { files: [new File(["商品名称\n杯子"], "商品.csv")] },
  });
  await screen.findByText("商品导入预览：1 行");
  const failure = vi
    .spyOn(Object.getPrototypeOf(localStorage), "setItem")
    .mockImplementation(() => {
      throw Error("空间不足");
    });
  fireEvent.click(screen.getByText("确认导入商品"));
  expect(loadData(localStorage).products).toHaveLength(0);
  expect(screen.getByText("商品导入预览：1 行")).toBeTruthy();
  failure.mockRestore();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByText("取消商品导入"));
  expect(screen.getByText("商品导入预览：1 行")).toBeTruthy();
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByText("取消商品导入"));
  expect(screen.queryByText("商品导入预览：1 行")).toBeNull();
  confirm.mockRestore();
});
