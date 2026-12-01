import { useEffect, useRef, useState } from "react";
import { useWorkspace } from "./context";
import type { Product } from "./domain";
import "./inventory.css";

export function InventoryPage() {
  const { data, commit, notify, setGuard } = useWorkspace();
  const [query, setQuery] = useState(""),
    [stockFilter, setStockFilter] = useState("all");
  const [editing, setEditing] = useState<Product | null>(null),
    [quantity, setQuantity] = useState(""),
    [validation, setValidation] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const dirty =
    editing !== null &&
    quantity !== (editing.inventory === null ? "" : String(editing.inventory));
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  useEffect(() => {
    const canLeave = () =>
      !dirtyRef.current || window.confirm("库存尚未保存，确定放弃修改吗？");
    setGuard(canLeave);
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      setGuard(null);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, []);
  const close = () => {
    if (dirty && !window.confirm("库存尚未保存，确定放弃修改吗？")) return;
    setEditing(null);
    setValidation("");
  };
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const text = quantity.trim();
    const count = text === "" ? null : Number(text);
    if (
      count !== null &&
      (!/^\d+$/.test(text) || !Number.isSafeInteger(count) || count < 0)
    ) {
      setValidation("库存须为非负整数，未知请留空；不支持小数或过大的数值。");
      inputRef.current?.focus();
      return;
    }
    const current = data.products.find((p) => p.id === editing.id);
    if (!current) {
      setValidation("商品已不存在，请关闭后重新选择。");
      return;
    }
    if (
      commit({
        ...data,
        products: data.products.map((p) =>
          p.id === editing.id ? { ...p, inventory: count } : p,
        ),
      })
    ) {
      setEditing(null);
      notify("库存已保存");
    }
  };
  const products = data.products.filter(
    (p) =>
      `${p.name} ${p.id}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()) &&
      (stockFilter === "all" ||
        (stockFilter === "unset"
          ? p.inventory === null
          : stockFilter === "zero"
            ? p.inventory === 0
            : p.inventory !== null && p.inventory > 0)),
  );
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>
            库存管理 <span className="count">{data.products.length}</span>
          </h2>
          <p>手动记下可售数量，让每一次发货心中有数。</p>
        </div>
      </div>
      <div className="inventory-summary">
        <div>
          <span>已记录库存</span>
          <strong>
            {data.products.filter((p) => p.inventory !== null).length}
            <small> 款商品</small>
          </strong>
        </div>
        <div>
          <span>零库存商品</span>
          <strong>
            {data.products.filter((p) => p.inventory === 0).length}
            <small> 款</small>
          </strong>
        </div>
        <div>
          <span>尚未记录</span>
          <strong>
            {data.products.filter((p) => p.inventory === null).length}
            <small> 款</small>
          </strong>
        </div>
      </div>
      <p className="inventory-help">
        库存由你手动维护。订单和商品状态变化不会自动扣减数量；未记录与零库存分别显示。
      </p>
      <div className="inventory-toolbar">
        <label>
          搜索库存商品
          <input
            type="search"
            placeholder="输入商品名称或编号"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          库存筛选
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
          >
            <option value="all">全部商品</option>
            <option value="positive">有库存</option>
            <option value="zero">零库存</option>
            <option value="unset">未记录库存</option>
          </select>
        </label>
      </div>
      <div className="surface">
        {!products.length ? (
          <div className="empty">
            <h3>
              {data.products.length
                ? "没有符合条件的商品"
                : "还没有商品可记录库存"}
            </h3>
            <p>
              {data.products.length
                ? "尝试其他名称或库存筛选条件。"
                : "先在选品库添加商品，再来维护数量。"}
            </p>
          </div>
        ) : (
          products.map((p) => (
            <article key={p.id} className="inventory-row">
              <div className="inventory-product">
                <h3>{p.name}</h3>
                <small>{p.id}</small>
                <span className="badge">{p.status}</span>
              </div>
              <div className="inventory-value">
                <strong>{p.inventory === null ? "—" : p.inventory}</strong>
                <span className={p.inventory === 0 ? "inventory-zero" : ""}>
                  {p.inventory === null
                    ? "未记录"
                    : p.inventory === 0
                      ? "缺货"
                      : "有库存"}
                </span>
              </div>
              <button
                onClick={() => {
                  setEditing(p);
                  setQuantity(p.inventory === null ? "" : String(p.inventory));
                  setValidation("");
                }}
              >
                修改库存
              </button>
            </article>
          ))
        )}
      </div>
      {editing && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-title"
          >
            <form onSubmit={save}>
              <div className="section-heading">
                <h2 id="inventory-title">修改库存</h2>
                <button type="button" aria-label="关闭库存编辑" onClick={close}>
                  ×
                </button>
              </div>
              <p>{editing.name}</p>
              <label>
                库存数量
                <input
                  ref={inputRef}
                  autoFocus
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setValidation("");
                  }}
                  aria-invalid={!!validation}
                  aria-describedby={
                    validation ? "inventory-error" : "inventory-hint"
                  }
                />
              </label>
              <p id="inventory-hint">
                输入非负整数；填 0 表示缺货，留空表示尚未记录。
              </p>
              {validation && (
                <p className="error" id="inventory-error" role="alert">
                  {validation}
                </p>
              )}
              <footer>
                <button type="button" onClick={close}>
                  取消
                </button>
                <button type="submit" className="primary">
                  保存库存
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
