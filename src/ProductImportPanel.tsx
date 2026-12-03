import { useWorkspace } from "./context";
import { previewProductImport, productTemplate } from "./productImport";
import { downloadText } from "./csv";
import type { Product } from "./domain";
import "./imports.css";
import { useCsvPreview } from "./useCsvPreview";
export function ProductImportPanel() {
  const { data, commit, notify, demo, loadError } = useWorkspace();
  const {
    source,
    setSource,
    preview,
    setPreview,
    error,
    setError,
    busy,
    read,
    clear,
  } = useCsvPreview<Product>("商品", demo || loadError, (text) =>
    previewProductImport(text, data.products),
  );
  const confirm = () => {
    if (!source || demo || loadError) return;
    try {
      const current = previewProductImport(source, data.products);
      setPreview(current);
      if (current.errors.length) {
        setError("存在错误，整批商品未导入。请修正 CSV 后重新选择文件。");
        return;
      }
      if (
        commit({ ...data, products: [...data.products, ...current.records] })
      ) {
        setSource("");
        setPreview(null);
        setError("");
        notify(`已导入 ${current.records.length} 个商品`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "校验失败");
    }
  };
  return (
    <section
      className="surface import-panel"
      aria-labelledby="product-import-title"
    >
      <div className="section-heading">
        <div>
          <h2 id="product-import-title">批量导入商品</h2>
          <p>把已有选品表格整理进工作台。</p>
        </div>
        <button
          onClick={() => downloadText("商品导入模板.csv", productTemplate())}
        >
          下载商品模板
        </button>
      </div>
      <p className="import-instructions">
        UTF-8 CSV，最大 2 MB；商品名称必填。金额单位为元，空白表示未知，0
        表示明确为零。图片链接以单元格内换行分隔。模板示例行请替换为你的商品。
      </p>
      <div className="import-warning">
        仅新增，不覆盖现有记录。没有商品编号时会生成编号；重复导入可能产生重复商品。
      </div>
      {(demo || loadError) && (
        <p className="import-warning">
          {demo
            ? "演示模式不导入文件，请先退出演示。"
            : "原数据读取失败，请先备份原始数据并恢复有效备份。"}
        </p>
      )}
      <label className="import-file">
        选择商品 CSV
        <input
          aria-label="选择商品 CSV"
          type="file"
          accept=".csv,text/csv"
          disabled={demo || loadError || busy}
          onChange={(e) => {
            void read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {busy && <p role="status">正在读取商品文件…</p>}
      {error && (
        <p role="alert" className="error import-error">
          {error}
        </p>
      )}
      {preview && (
        <div className="import-preview">
          <div className="import-preview-heading">
            <strong>商品导入预览：{preview.rowCount} 行</strong>
            <span>
              {preview.errors.length
                ? `${preview.errors.length} 行错误 · 整批暂停`
                : "校验通过 · 待确认"}
            </span>
          </div>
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
                  <th>商品名称</th>
                  <th>商品状态</th>
                  <th>库存数量</th>
                  <th>编号</th>
                </tr>
              </thead>
              <tbody>
                {preview.records.slice(0, 20).map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.status}</td>
                    <td>{p.inventory ?? "未记录"}</td>
                    <td>{p.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.records.length > 20 && (
            <p>预览前 20 条，确认后导入全部有效记录。</p>
          )}
          <footer>
            <button onClick={clear}>取消商品导入</button>
            <button
              className="primary"
              disabled={demo || loadError || preview.errors.length > 0 || busy}
              onClick={confirm}
            >
              确认导入商品
            </button>
          </footer>
        </div>
      )}
    </section>
  );
}
