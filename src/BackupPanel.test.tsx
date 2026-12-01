import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { WorkspaceProvider, useWorkspace } from "./context";
import { createProduct } from "./domain";
import { persistData, STORAGE_KEY } from "./storage";
import { BackupPanel } from "./BackupPanel";
function Records() {
  const { data } = useWorkspace();
  return (
    <output aria-label="商品记录">
      {data.products.map((p) => p.name).join(",")}
    </output>
  );
}
it("恢复前预览，取消保留原数据，明确确认后整库替换", async () => {
  const old = createProduct({ name: "旧商品", sourceUrl: "", notes: "" });
  const next = createProduct({ name: "备份商品", sourceUrl: "", notes: "" });
  persistData(localStorage, { version: 1, products: [old], orders: [] });
  render(
    <WorkspaceProvider>
      <BackupPanel />
      <Records />
    </WorkspaceProvider>,
  );
  const file = new File(
    [JSON.stringify({ version: 1, products: [next], orders: [] })],
    "backup.json",
    { type: "application/json" },
  );
  const choose = () =>
    fireEvent.change(screen.getByLabelText("选择备份文件"), {
      target: { files: [file] },
    });
  choose();
  await screen.findByText("恢复预览");
  expect(screen.getByLabelText("商品记录").textContent).toBe("旧商品");
  expect(
    (screen.getByText("确认替换并恢复") as HTMLButtonElement).disabled,
  ).toBe(true);
  fireEvent.click(screen.getByText("取消恢复"));
  expect(screen.getByLabelText("商品记录").textContent).toBe("旧商品");
  choose();
  await screen.findByText("恢复预览");
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("确认替换并恢复"));
  expect(screen.getByLabelText("商品记录").textContent).toBe("备份商品");
});
it("损坏的当前存储可经确认恢复，不会静默清空", async () => {
  localStorage.setItem(STORAGE_KEY, "{broken");
  render(
    <WorkspaceProvider>
      <BackupPanel />
      <Records />
    </WorkspaceProvider>,
  );
  expect(localStorage.getItem(STORAGE_KEY)).toBe("{broken");
  expect(screen.getByText("导出原始存储文件")).toBeTruthy();
  const file = new File(
    [JSON.stringify({ version: 1, products: [], orders: [] })],
    "backup.json",
  );
  fireEvent.change(screen.getByLabelText("选择备份文件"), {
    target: { files: [file] },
  });
  await screen.findByText("恢复预览");
  expect(localStorage.getItem(STORAGE_KEY)).toBe("{broken");
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("确认替换并恢复"));
  await waitFor(() =>
    expect(screen.queryByText("导出原始存储文件")).toBeNull(),
  );
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
    version: 1,
    products: [],
    orders: [],
  });
});

it("损坏备份在预览前被拒绝且原记录保持完整", async () => {
  const old = createProduct({ name: "保留商品", sourceUrl: "", notes: "" });
  persistData(localStorage, { version: 1, products: [old], orders: [] });
  render(
    <WorkspaceProvider>
      <BackupPanel />
      <Records />
    </WorkspaceProvider>,
  );
  fireEvent.change(screen.getByLabelText("选择备份文件"), {
    target: { files: [new File(["not json"], "bad.json")] },
  });
  await screen.findByRole("alert");
  expect(screen.queryByText("恢复预览")).toBeNull();
  expect(screen.getByLabelText("商品记录").textContent).toBe("保留商品");
});
function DemoToggle() {
  const { setDemo } = useWorkspace();
  return <button onClick={() => setDemo(true)}>进入演示</button>;
}
it("演示模式禁用备份和恢复操作", () => {
  render(
    <WorkspaceProvider>
      <BackupPanel />
      <DemoToggle />
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText("进入演示"));
  expect(screen.getByText(/演示模式不允许导出或恢复备份/)).toBeTruthy();
  expect(screen.queryByLabelText("选择备份文件")).toBeNull();
  expect(screen.queryByText("导出当前备份", { selector: "button" })).toBeNull();
});
