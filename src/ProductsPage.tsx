import { useEffect, useState } from "react";
import {
  createProduct,
  safeUrl,
  formatMoney,
  costKeys,
  productStatuses,
  type Product,
  type Costs,
} from "./domain";
import { useWorkspace } from "./context";
import {
  costLabels,
  estimateProfit,
  parseMoney,
  moneyInput,
  selectProducts,
  type ProductSort,
} from "./profit";
import "./profit.css";
function ProfitSummary({ product }: { product: Product }) {
  const result = estimateProfit(product);
  return (
    <div className="profit-summary">
      <small>预计售价 {formatMoney(product.price)}</small>
      <strong
        className={result.amount !== null && result.amount < 0 ? "loss" : ""}
      >
        {result.amount === null
          ? "利润待估算"
          : `${result.complete ? "预计利润" : "暂估利润"} ${formatMoney(result.amount)}`}
      </strong>
      <small>
        {result.complete
          ? result.margin === null
            ? "零售价，利润率不适用"
            : `预计利润率 ${result.margin.toFixed(1)}%`
          : `成本待补充：${result.missing.map((k) => costLabels[k]).join("、") || "请填写售价"}`}
      </small>
    </div>
  );
}
export function ProductsPage() {
  const { data, commit, notify, setGuard, filter } = useWorkspace();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState(filter),
    [sort, setSort] = useState<ProductSort>("default");
  const [price, setPrice] = useState(""),
    [costInputs, setCostInputs] = useState<Record<keyof Costs, string>>({
      purchase: "",
      shipping: "",
      packaging: "",
      platform: "",
      promotion: "",
    });
  useEffect(() => setStatus(filter), [filter]);
  const [editing, setEditing] = useState<Product | null | undefined>(undefined),
    [name, setName] = useState(""),
    [sourceUrl, setSource] = useState(""),
    [notes, setNotes] = useState(""),
    [validation, setValidation] = useState("");
  const [moneyErrors, setMoneyErrors] = useState<Record<string, string>>({});
  const dirty =
    editing !== undefined &&
    (name !== (editing?.name ?? "") ||
      sourceUrl !== (editing?.sourceUrl ?? "") ||
      notes !== (editing?.notes ?? "") ||
      price !== moneyInput(editing?.price ?? null) ||
      costKeys.some(
        (k) => costInputs[k] !== moneyInput(editing?.costs[k] ?? null),
      ));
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
    setPrice(moneyInput(p?.price ?? null));
    setCostInputs(
      Object.fromEntries(
        costKeys.map((k) => [k, moneyInput(p?.costs[k] ?? null)]),
      ) as Record<keyof Costs, string>,
    );
    setValidation("");
    setMoneyErrors({});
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
    const errors: Record<string, string> = {};
    const parseField = (key: string, label: string, text: string) => {
      try {
        return parseMoney(text);
      } catch (e) {
        errors[key] =
          label + "：" + (e instanceof Error ? e.message : "金额格式不正确");
        return null;
      }
    };
    const values = {
      price: parseField("price", "预计售价", price),
      costs: Object.fromEntries(
        costKeys.map((k) => [k, parseField(k, costLabels[k], costInputs[k])]),
      ) as Costs,
    };
    setMoneyErrors(errors);
    setValidation("");
    if (Object.keys(errors).length) {
      document
        .getElementById("product-money-" + Object.keys(errors)[0])
        ?.focus();
      return;
    }
    const latest = editing
      ? data.products.find((x) => x.id === editing.id)
      : null;
    if (editing && !latest) {
      setValidation("该商品已不存在，请关闭后重试");
      return;
    }
    const p = latest
      ? { ...latest, name: name.trim(), sourceUrl, notes, ...values }
      : { ...createProduct({ name, sourceUrl, notes }), ...values };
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
      <div className="product-toolbar">
        <label>
          搜索商品
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="商品名称或编号"
            type="search"
          />
        </label>
        <label>
          商品状态
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">全部状态</option>
            {productStatuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          排序方式
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as ProductSort)}
          >
            <option value="default">默认顺序</option>
            <option value="price-asc">售价从低到高</option>
            <option value="price-desc">售价从高到低</option>
            <option value="profit-desc">完整预计利润从高到低</option>
          </select>
        </label>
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
            {!selectProducts(data.products, query, status, sort).length && (
              <div className="empty">
                <h3>没有找到符合条件的商品</h3>
                <button
                  onClick={() => {
                    setQuery("");
                    setStatus("");
                  }}
                >
                  清除筛选
                </button>
              </div>
            )}
            {selectProducts(data.products, query, status, sort).map((p, i) => (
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
                <ProfitSummary product={p} />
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
              <fieldset className="cost-fields">
                <legend>售价与单件成本（元）</legend>
                <p>
                  未知请留空，确认为零请填
                  0。按订单或批次报价的成本，请先换算为单件。
                </p>
                <label>
                  预计售价
                  <input
                    inputMode="decimal"
                    aria-label="预计售价"
                    id="product-money-price"
                    aria-invalid={!!moneyErrors.price}
                    aria-describedby={
                      moneyErrors.price ? "product-error-price" : undefined
                    }
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      setMoneyErrors((prev) => ({ ...prev, price: "" }));
                    }}
                    placeholder="待补充"
                  />
                  {moneyErrors.price && (
                    <span
                      className="error"
                      role="alert"
                      id="product-error-price"
                    >
                      {moneyErrors.price}
                    </span>
                  )}
                </label>
                {costKeys.map((k) => (
                  <label key={k}>
                    {costLabels[k]}
                    <input
                      inputMode="decimal"
                      aria-label={costLabels[k]}
                      id={"product-money-" + k}
                      aria-invalid={!!moneyErrors[k]}
                      aria-describedby={
                        moneyErrors[k] ? "product-error-" + k : undefined
                      }
                      value={costInputs[k]}
                      onChange={(e) => {
                        setCostInputs({ ...costInputs, [k]: e.target.value });
                        setMoneyErrors((prev) => ({ ...prev, [k]: "" }));
                      }}
                      placeholder="待补充"
                    />
                    {moneyErrors[k] && (
                      <span
                        className="error"
                        role="alert"
                        id={"product-error-" + k}
                      >
                        {moneyErrors[k]}
                      </span>
                    )}
                  </label>
                ))}
              </fieldset>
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
