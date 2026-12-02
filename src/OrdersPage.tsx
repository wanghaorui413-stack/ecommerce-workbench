import { useEffect, useRef, useState, type FormEvent } from "react";
import { useWorkspace } from "./context";
import { formatMoney, orderStatuses, type Order } from "./domain";
import "./orders.css";
import { parseMoney, moneyInput } from "./money";

type Draft = {
  productId: string;
  quantity: string;
  amount: string;
  date: string;
  status: Order["status"];
  notes: string;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const newDraft = (): Draft => ({
  productId: "",
  quantity: "1",
  amount: "",
  date: today(),
  status: "待发货",
  notes: "",
});
const toDraft = (order: Order): Draft => ({
  productId: order.productId,
  quantity: String(order.quantity),
  amount: moneyInput(order.totalAmount),
  date: order.date,
  status: order.status,
  notes: order.notes,
});

export function OrdersPage() {
  const { data, commit, notify, navigate, filter, setGuard } = useWorkspace();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(filter);
  const [editing, setEditing] = useState<Order | null | undefined>(undefined);
  const [draft, setDraft] = useState<Draft>(newDraft);
  const [initial, setInitial] = useState<Draft>(newDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty =
    editing !== undefined && JSON.stringify(draft) !== JSON.stringify(initial);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const leave = () =>
    !dirtyRef.current || window.confirm("有未保存的订单修改，确定放弃吗？");
  useEffect(() => setStatus(filter), [filter]);
  useEffect(() => {
    setGuard(leave);
    const unload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => {
      setGuard(null);
      window.removeEventListener("beforeunload", unload);
    };
  }, []);
  function open(order: Order | null) {
    if (!leave()) return;
    const next = order ? toDraft(order) : newDraft();
    setDraft(next);
    setInitial(next);
    setEditing(order);
    setErrors({});
  }
  function close() {
    if (leave()) setEditing(undefined);
  }
  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }
  function save(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const product = data.products.find((p) => p.id === draft.productId);
    if (!product) nextErrors.productId = "请选择已有商品";
    const quantity = Number(draft.quantity);
    if (
      !/^\d+$/.test(draft.quantity) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    )
      nextErrors.quantity = "数量须为正整数";
    let totalAmount = 0;
    try {
      const amount = parseMoney(draft.amount);
      if (amount === null) throw Error("请填写整单成交金额");
      totalAmount = amount;
    } catch (e) {
      nextErrors.amount = "金额须为非负数，最多两位小数";
    }
    const parsedDate = new Date(draft.date + "T00:00:00Z");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(draft.date) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== draft.date
    )
      nextErrors.date = "请填写有效日期";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document.getElementById("order-" + Object.keys(nextErrors)[0])?.focus();
      return;
    }
    const order: Order = {
      id: editing?.id ?? crypto.randomUUID(),
      productId: draft.productId,
      productName:
        editing?.productId === draft.productId
          ? editing.productName
          : product!.name,
      quantity,
      totalAmount,
      date: draft.date,
      status: draft.status,
      notes: draft.notes.trim(),
    };
    const orders = editing
      ? data.orders.map((o) => (o.id === order.id ? order : o))
      : [order, ...data.orders];
    if (commit({ ...data, orders })) {
      setEditing(undefined);
      notify("订单已保存");
    }
  }
  function remove(order: Order) {
    if (
      window.confirm(
        `确定删除订单“${order.productName}”吗？此操作不会改变库存。`,
      ) &&
      commit({ ...data, orders: data.orders.filter((o) => o.id !== order.id) })
    )
      notify("订单已删除");
  }
  const rows = data.orders.filter(
    (o) =>
      (!status || o.status === status) &&
      (!query ||
        `${o.productName} ${o.id}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  const error = (key: string) =>
    errors[key] && (
      <span
        className="order-field-error"
        id={"order-error-" + key}
        role="alert"
      >
        {errors[key]}
      </span>
    );
  return (
    <div className="orders-page">
      <div className="section-heading">
        <div>
          <h2>
            订单管理 <span className="count">{data.orders.length}</span>
          </h2>
          <p>从每一次成交到妥善交付，让订单有迹可循。</p>
        </div>
        <button
          className="primary"
          onClick={() => open(null)}
          disabled={!data.products.length}
        >
          新增订单
        </button>
      </div>
      <div className="order-summary">
        <div>
          <span>待发货</span>
          <strong>
            {data.orders.filter((o) => o.status === "待发货").length}
            <small> 笔订单</small>
          </strong>
        </div>
        <div>
          <span>已完成成交额</span>
          <strong>
            {formatMoney(
              data.orders
                .filter((o) => o.status === "完成")
                .reduce((sum, o) => sum + o.totalAmount, 0),
            )}
          </strong>
        </div>
        <div>
          <span>退款记录</span>
          <strong>
            {data.orders.filter((o) => o.status === "退款").length}
            <small> 笔订单</small>
          </strong>
        </div>
      </div>
      <div className="surface">
        <div className="order-tools">
          <label>
            搜索订单
            <input
              type="search"
              placeholder="商品名称或订单编号"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            筛选状态
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">全部状态</option>
              {orderStatuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        {!data.products.length ? (
          <div className="empty">
            <div className="empty-icon">▣</div>
            <h3>先记录商品，再添加第一笔成交</h3>
            <p>每笔订单关联一种商品，方便你核对历史记录。</p>
            <button onClick={() => navigate("products")}>前往选品库</button>
          </div>
        ) : !rows.length ? (
          <div className="empty">
            <h3>
              {data.orders.length ? "没有符合条件的订单" : "还没有订单记录"}
            </h3>
            <p>
              {data.orders.length
                ? "试试其他名称或状态。"
                : "成交后记录商品、整单金额和发货状态。"}
            </p>
            {!data.orders.length && (
              <button onClick={() => open(null)}>记录第一笔订单</button>
            )}
          </div>
        ) : (
          <div className="order-list">
            {rows.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-main">
                  <span className={"order-status order-status-" + order.status}>
                    {order.status}
                  </span>
                  <h3>{order.productName}</h3>
                  <p>
                    {order.date} · {order.quantity} 件
                  </p>
                  <small>订单编号：{order.id}</small>
                  {order.notes && <p className="order-notes">{order.notes}</p>}
                </div>
                <div className="order-total">
                  <span>整单成交金额</span>
                  <strong>{formatMoney(order.totalAmount)}</strong>
                  <div className="row-actions">
                    <button onClick={() => open(order)}>编辑</button>
                    <button className="danger" onClick={() => remove(order)}>
                      删除
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      <p className="order-footnote">
        统计包含全部记录，仅已完成订单计入成交额；退款单列。订单变动不会自动扣减库存。
      </p>
      {editing !== undefined && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-form-title"
          >
            <form noValidate onSubmit={save}>
              <div className="section-heading">
                <h2 id="order-form-title">
                  {editing ? "编辑订单" : "新增订单"}
                </h2>
                <button type="button" aria-label="关闭订单表单" onClick={close}>
                  ×
                </button>
              </div>
              <label htmlFor="order-productId">商品</label>
              <select
                autoFocus
                id="order-productId"
                value={draft.productId}
                onChange={(e) => field("productId", e.target.value)}
                aria-invalid={!!errors.productId}
                aria-describedby={
                  errors.productId ? "order-error-productId" : undefined
                }
              >
                <option value="">请选择商品</option>
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.id.slice(0, 8)}
                  </option>
                ))}
              </select>
              {error("productId")}
              <div className="order-form-grid">
                <div>
                  <label htmlFor="order-quantity">数量</label>
                  <input
                    id="order-quantity"
                    inputMode="numeric"
                    value={draft.quantity}
                    onChange={(e) => field("quantity", e.target.value)}
                    aria-invalid={!!errors.quantity}
                  />
                  {error("quantity")}
                </div>
                <div>
                  <label htmlFor="order-amount">整单成交金额（元）</label>
                  <input
                    id="order-amount"
                    inputMode="decimal"
                    placeholder="例如 120.00"
                    value={draft.amount}
                    onChange={(e) => field("amount", e.target.value)}
                    aria-invalid={!!errors.amount}
                  />
                  {error("amount")}
                </div>
              </div>
              <p className="order-help">
                填写整单实际成交金额，不是单价，汇总时不会再乘数量。
              </p>
              <div className="order-form-grid">
                <div>
                  <label htmlFor="order-date">下单日期</label>
                  <input
                    id="order-date"
                    type="date"
                    value={draft.date}
                    onChange={(e) => field("date", e.target.value)}
                    aria-invalid={!!errors.date}
                  />
                  {error("date")}
                </div>
                <div>
                  <label htmlFor="order-status">订单状态</label>
                  <select
                    id="order-status"
                    value={draft.status}
                    onChange={(e) =>
                      field("status", e.target.value as Order["status"])
                    }
                  >
                    {orderStatuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <label htmlFor="order-notes">订单备注</label>
              <textarea
                id="order-notes"
                rows={3}
                value={draft.notes}
                onChange={(e) => field("notes", e.target.value)}
                placeholder="记录发货或售后情况"
              />
              <footer>
                <button type="button" onClick={close}>
                  取消
                </button>
                <button className="primary" type="submit">
                  保存订单
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
