import { useEffect, useRef, useState } from "react";
import { useWorkspace } from "./context";
import { previewOrderImport, orderTemplate } from "./orderImport";
import { downloadText, readCsvFile, type ImportPreview } from "./csv";
import { formatMoney, type Order } from "./domain";
import "./imports.css";
export function OrderImportPanel({
  onDirtyChange,
}: { onDirtyChange?: (dirty: boolean) => void } = {}) {
  const { data, commit, notify, demo, loadError, registerGuard } =
    useWorkspace();
  const [source, setSource] = useState(""),
    [preview, setPreview] = useState<ImportPreview<Order> | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dirty = !!source || busy;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const generation = useRef(0);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (onDirtyChange) return;
    const unregister = registerGuard(
      () =>
        !dirtyRef.current ||
        window.confirm("订单导入尚未确认，确定放弃预览吗？"),
    );
    const unload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => {
      unregister();
      window.removeEventListener("beforeunload", unload);
    };
  }, [registerGuard, onDirtyChange]);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  useEffect(() => {
    generation.current++;
    setSource("");
    setPreview(null);
    setBusy(false);
    setError("");
  }, [demo, loadError]);
  async function read(file: File | undefined) {
    if (!file || demo || loadError) return;
    if (source && !window.confirm("替换当前订单导入预览吗？")) return;
    const token = ++generation.current;
    setBusy(true);
    setSource("");
    setPreview(null);
    setError("");
    try {
      const text = await readCsvFile(file);
      const result = previewOrderImport(text, data.products, data.orders);
      if (token === generation.current) {
        setSource(text);
        setPreview(result);
      }
    } catch (e) {
      if (token === generation.current)
        setError(e instanceof Error ? e.message : "读取失败");
    } finally {
      if (token === generation.current) setBusy(false);
    }
  }
  function clear() {
    if (source && !window.confirm("放弃当前订单导入预览吗？")) return;
    generation.current++;
    setSource("");
    setPreview(null);
    setError("");
    setBusy(false);
  }
  function confirm() {
    if (!source || demo || loadError) return;
    try {
      const current = previewOrderImport(source, data.products, data.orders);
      setPreview(current);
      if (current.errors.length) {
        setError("存在错误，整批订单未导入。请修正表格后重新选择。");
        return;
      }
      if (commit({ ...data, orders: [...data.orders, ...current.records] })) {
        setSource("");
        setPreview(null);
        setError("");
        notify(`已导入 ${current.records.length} 笔订单`);
      } else setError("保存失败，整批订单未导入；请检查本地存储后重试。");
    } catch (e) {
      setError(e instanceof Error ? e.message : "校验失败");
    }
  }
  function template() {
    try {
      downloadText("订单导入模板.csv", orderTemplate(data.products[0]?.id));
    } catch {
      setError("模板下载失败，请重试");
    }
  }
  return (
    <section
      className="surface import-panel"
      aria-labelledby="order-import-title"
    >
      <div className="section-heading">
        <div>
          <h2 id="order-import-title">批量导入订单</h2>
          <p>把已有成交记录整理进工作台。</p>
        </div>
        <button onClick={template}>下载订单模板</button>
      </div>
      <p className="import-instructions">
        UTF-8 CSV，最大 2
        MB；商品编号、数量、整单成交金额和下单日期必填。金额单位为元，允许
        0，最多两位小数；日期使用年-月-日。请替换模板示例行。
      </p>
      <div className="import-warning">
        仅新增，不覆盖现有订单；不会自动扣减库存。没有订单编号时会生成编号，重复导入可能产生重复订单。
      </div>
      {(demo || loadError) && (
        <p className="import-warning">
          {demo
            ? "演示模式不导入文件，请先退出演示。"
            : "原数据读取失败，请先备份原始数据并恢复有效备份。"}
        </p>
      )}
      {!data.products.length && (
        <p className="import-warning">
          请先录入或导入商品，订单需要关联已有商品编号。
        </p>
      )}
      <label className="import-file">
        选择订单 CSV
        <input
          aria-label="选择订单 CSV"
          type="file"
          accept=".csv,text/csv"
          disabled={demo || loadError || busy}
          onChange={(e) => {
            void read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {busy && <p role="status">正在读取订单文件…</p>}
      {error && (
        <p role="alert" className="error import-error">
          {error}
        </p>
      )}
      {preview && (
        <div className="import-preview">
          <div className="import-preview-heading">
            <strong>订单导入预览：{preview.rowCount} 行</strong>
            <span>
              {preview.errors.length
                ? `${preview.errors.length} 行错误 · 整批暂停`
                : "校验通过 · 待确认"}
            </span>
          </div>
          {preview.generatedIds > 0 && (
            <p>
              其中 {preview.generatedIds}{" "}
              笔将生成订单编号，重复导入可能新增重复记录。
            </p>
          )}
          {preview.errors.length > 0 && (
            <ul role="alert" className="import-errors">
              {preview.errors.map((e, i) => (
                <li key={i}>
                  第 {e.row} 行：{e.message}
                </li>
              ))}
            </ul>
          )}
          <div className="import-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>商品</th>
                  <th>数量</th>
                  <th>整单成交金额</th>
                  <th>下单日期</th>
                  <th>状态</th>
                  <th>订单编号</th>
                </tr>
              </thead>
              <tbody>
                {preview.records.slice(0, 20).map((o) => (
                  <tr key={o.id}>
                    <td>{o.productName}</td>
                    <td>{o.quantity}</td>
                    <td>{formatMoney(o.totalAmount)}</td>
                    <td>{o.date}</td>
                    <td>{o.status}</td>
                    <td>{o.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.records.length > 20 && (
            <p>预览前 20 条，确认后导入全部有效记录。</p>
          )}
          <footer>
            <button onClick={clear}>取消订单导入</button>
            <button
              className="primary"
              disabled={demo || loadError || busy || preview.errors.length > 0}
              onClick={confirm}
            >
              确认导入订单
            </button>
          </footer>
        </div>
      )}
    </section>
  );
}
