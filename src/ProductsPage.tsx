import { useEffect, useState } from "react";
import { createProduct, safeUrl, type Product } from "./domain";
import { useWorkspace } from "./context";
export function ProductsPage() {
  const { data, commit, notify, setGuard } = useWorkspace();
  const [editing, setEditing] = useState<Product | null | undefined>(undefined),
    [name, setName] = useState(""),
    [sourceUrl, setSource] = useState(""),
    [notes, setNotes] = useState(""),
    [validation, setValidation] = useState("");
  const dirty =
    editing !== undefined &&
    (name !== (editing?.name ?? "") ||
      sourceUrl !== (editing?.sourceUrl ?? "") ||
      notes !== (editing?.notes ?? ""));
  const canLeave = () =>
    !dirty || window.confirm("有未保存的修改，确定放弃吗？");
  useEffect(() => {
    setGuard(canLeave);
    const listener = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", listener);
    return () => {
      setGuard(null);
      window.removeEventListener("beforeunload", listener);
    };
  }, [dirty]);
  const open = (p: Product | null) => {
    if (!canLeave()) return;
    setEditing(p);
    setName(p?.name ?? "");
    setSource(p?.sourceUrl ?? "");
    setNotes(p?.notes ?? "");
    setValidation("");
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidation("请填写商品名称");
      return;
    }
    if (sourceUrl && !safeUrl(sourceUrl)) {
      setValidation("货源链接须为有效的 http 或 https 地址");
      return;
    }
    const p = editing
      ? { ...editing, name: name.trim(), sourceUrl, notes }
      : createProduct({ name, sourceUrl, notes });
    if (
      commit({
        ...data,
        products: editing
          ? data.products.map((x) => (x.id === p.id ? p : x))
          : [...data.products, p],
      })
    ) {
      setEditing(undefined);
      notify("商品已保存");
    }
  };
  const remove = (p: Product) => {
    if (data.orders.some((o) => o.productId === p.id)) {
      notify("该商品已关联订单，请改为停售以保留历史记录");
      return;
    }
    if (
      window.confirm("确定删除商品“" + p.name + "”吗？") &&
      commit({ ...data, products: data.products.filter((x) => x.id !== p.id) })
    )
      notify("商品已删除");
  };
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>
            选品库 <span className="count">{data.products.length}</span>
          </h2>
          <p>把灵感变成商品，从一条选品记录开始。</p>
        </div>
        <button className="primary" onClick={() => open(null)}>
          ＋ 新增商品
        </button>
      </div>
      <div className="surface">
        <div className="table-heading">
          <strong>全部候选商品</strong>
          <span>先记录，再判断</span>
        </div>
        {!data.products.length ? (
          <div className="empty">
            <div className="empty-icon">◇</div>
            <h3>你的下一件好商品，从这里开始</h3>
            <p>记录商品名称与货源，让每一个选品想法都有迹可循。</p>
            <button onClick={() => open(null)}>添加第一个商品</button>
          </div>
        ) : (
          <div className="product-list">
            {data.products.map((p, i) => (
              <article key={p.id} className="product-row">
                <div className={"product-art art-" + (i % 3)}>
                  <span>◇</span>
                </div>
                <div className="product-info">
                  <h3>{p.name}</h3>
                  <small>{p.id}</small>
                  <p>{p.notes || "暂无选品备注"}</p>
                  {safeUrl(p.sourceUrl) && (
                    <a
                      href={safeUrl(p.sourceUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      查看货源
                    </a>
                  )}
                </div>
                <span className="badge">{p.status}</span>
                <div className="row-actions">
                  <button onClick={() => open(p)}>编辑</button>
                  <button className="danger" onClick={() => remove(p)}>
                    删除
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {editing !== undefined && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-title"
          >
            <form onSubmit={save}>
              <div className="section-heading">
                <h2 id="product-form-title">
                  {editing ? "编辑商品" : "新增候选商品"}
                </h2>
                <button
                  type="button"
                  aria-label="关闭"
                  onClick={() => {
                    if (canLeave()) setEditing(undefined);
                  }}
                >
                  ×
                </button>
              </div>
              <label>
                商品名称
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：日常通勤帆布包"
                  required
                  maxLength={200}
                />
              </label>
              <label>
                货源链接
                <input
                  value={sourceUrl}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="https://"
                />
              </label>
              <label>
                选品备注
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="记录目标人群、特点或待确认事项"
                  rows={4}
                />
              </label>
              {validation && (
                <p role="alert" className="error">
                  {validation}
                </p>
              )}
              <footer>
                <button
                  type="button"
                  onClick={() => {
                    if (canLeave()) setEditing(undefined);
                  }}
                >
                  取消
                </button>
                <button className="primary" type="submit">
                  保存商品
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
