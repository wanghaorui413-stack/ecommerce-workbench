import { useEffect, useState, type FormEvent } from "react";
import { useWorkspace } from "./context";
import { formatMoney, productStatuses, safeUrl, type Product } from "./domain";
import "./listing.css";

type Draft = Pick<Product, "title" | "sellingPoints" | "status"> & {
  price: string;
  images: string[];
};
function draftOf(product: Product): Draft {
  return {
    title: product.title,
    sellingPoints: product.sellingPoints,
    status: product.status,
    price: product.price === null ? "" : (product.price / 100).toFixed(2),
    images: [...product.imageUrls],
  };
}
function ListingEditor({
  product,
  onDirtyChange,
}: {
  product: Product;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { data, commit, notify, setGuard } = useWorkspace();
  const [saved, setSaved] = useState(() => draftOf(product));
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState("");
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  useEffect(() => {
    onDirtyChange(dirty);
    setGuard(
      () => !dirty || window.confirm("有未保存的上架信息，确定放弃吗？"),
    );
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      onDirtyChange(false);
      setGuard(null);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [dirty]);
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (draft.price && !/^\d+(\.\d{1,2})?$/.test(draft.price)) {
      setError("售价须为非负金额，最多两位小数");
      return;
    }
    const price =
      draft.price === "" ? null : Math.round(Number(draft.price) * 100);
    if (price !== null && !Number.isSafeInteger(price)) {
      setError("售价超出可记录范围");
      return;
    }
    const imageUrls = draft.images.map((value) => value.trim()).filter(Boolean);
    if (imageUrls.some((url) => !safeUrl(url))) {
      setError("图片链接须为有效的 http 或 https 地址");
      return;
    }
    const latest = data.products.find((item) => item.id === product.id);
    if (!latest) {
      setError("商品已不存在，请重新选择");
      return;
    }
    const next = {
      ...latest,
      title: draft.title.trim(),
      sellingPoints: draft.sellingPoints.trim(),
      status: draft.status,
      price,
      imageUrls,
    };
    if (
      commit({
        ...data,
        products: data.products.map((item) =>
          item.id === product.id ? next : item,
        ),
      })
    ) {
      const normalized = draftOf(next);
      setDraft(normalized);
      setSaved(normalized);
      notify("上架信息已保存");
    }
  };
  const copy = async () => {
    const text = [
      draft.title || product.name,
      draft.sellingPoints,
      draft.price ? `售价：¥${draft.price}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      notify("上架文案已复制");
    } catch {
      setError("复制失败，请手动选取标题和卖点复制");
    }
  };
  return (
    <section className="surface listing-editor">
      <form onSubmit={save}>
        <div className="listing-editor-head">
          <div>
            <span className="listing-kicker">上架资料</span>
            <h3>{product.name}</h3>
          </div>
          <span className="badge">{draft.status}</span>
        </div>
        <label>
          上架标题
          <input
            value={draft.title}
            onChange={(event) => update("title", event.target.value)}
            maxLength={200}
            placeholder="让顾客一眼看懂商品的特点"
          />
        </label>
        <label>
          商品卖点
          <textarea
            rows={5}
            value={draft.sellingPoints}
            onChange={(event) => update("sellingPoints", event.target.value)}
            placeholder="适用人群、使用场景、材质与特色……"
          />
        </label>
        <div className="listing-fields">
          <label>
            售价（元）
            <input
              inputMode="decimal"
              value={draft.price}
              onChange={(event) => update("price", event.target.value)}
              placeholder="未填写"
            />
          </label>
          <label>
            商品状态
            <select
              value={draft.status}
              onChange={(event) =>
                update("status", event.target.value as Product["status"])
              }
            >
              {productStatuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="listing-image-heading">
          <h3>商品图片</h3>
          <button
            type="button"
            onClick={() => update("images", [...draft.images, ""])}
          >
            添加图片链接
          </button>
        </div>
        <p className="listing-help">使用公开图片链接；链接内容不随备份保存。</p>
        {draft.images.map((url, index) => (
          <div className="listing-image-row" key={index}>
            <label>
              图片链接 {index + 1}
              <input
                value={url}
                onChange={(event) =>
                  update(
                    "images",
                    draft.images.map((value, i) =>
                      i === index ? event.target.value : value,
                    ),
                  )
                }
                placeholder="https://"
              />
            </label>
            {safeUrl(url) && (
              <figure>
                <img
                  src={safeUrl(url)}
                  alt={`商品图片预览 ${index + 1}`}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                  onLoad={(event) => {
                    event.currentTarget.style.display = "block";
                  }}
                  referrerPolicy="no-referrer"
                />
                <figcaption>图片预览</figcaption>
              </figure>
            )}
            <button
              type="button"
              className="danger"
              aria-label={`移除图片 ${index + 1}`}
              onClick={() =>
                update(
                  "images",
                  draft.images.filter((_, i) => i !== index),
                )
              }
            >
              移除
            </button>
          </div>
        ))}
        {safeUrl(product.sourceUrl) && (
          <a
            className="listing-source"
            href={safeUrl(product.sourceUrl)}
            target="_blank"
            rel="noreferrer"
          >
            查看商品货源
          </a>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <footer className="listing-footer">
          <span>{dirty ? "有未保存的修改" : "资料已同步到当前工作区"}</span>
          <div>
            <button
              type="button"
              onClick={() => {
                if (!dirty || window.confirm("确定放弃未保存的上架信息？")) {
                  setDraft(saved);
                  setError("");
                }
              }}
            >
              取消修改
            </button>
            <button type="button" onClick={copy}>
              复制文案
            </button>
            <button type="submit" className="primary">
              保存上架信息
            </button>
          </div>
        </footer>
      </form>
    </section>
  );
}
export function ListingPage() {
  const { data, navigate, filter } = useWorkspace();
  const [status, setStatus] = useState(filter);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [editorDirty, setEditorDirty] = useState(false);
  const canSwitch = () =>
    !editorDirty || window.confirm("有未保存的上架信息，确定放弃吗？");
  useEffect(() => setStatus(filter), [filter]);
  const visible = data.products.filter(
    (product) =>
      (!status || product.status === status) &&
      `${product.name} ${product.id}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const product = visible.find((item) => item.id === selectedId) ?? visible[0];
  const selectProduct = (id: string) => {
    if (product?.id !== id && !canSwitch()) return;
    setSelectedId(id);
  };
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>上架准备</h2>
          <p>把商品资料准备齐，让每一次上架更从容。</p>
        </div>
        <span className="listing-total">
          {data.products.filter((item) => item.status === "准备上架").length}{" "}
          件准备上架
        </span>
      </div>
      {!data.products.length ? (
        <div className="surface empty">
          <h3>先选一件值得卖的商品</h3>
          <p>添加候选商品后，在这里整理上架资料。</p>
          <button className="primary" onClick={() => navigate("products")}>
            前往选品库
          </button>
        </div>
      ) : (
        <>
          <div className="listing-toolbar">
            <label>
              搜索商品
              <input
                value={search}
                onChange={(event) => {
                  if (canSwitch()) setSearch(event.target.value);
                }}
                placeholder="商品名称或编号"
              />
            </label>
            <label>
              筛选商品状态
              <select
                value={status}
                onChange={(event) => {
                  if (canSwitch()) setStatus(event.target.value);
                }}
              >
                <option value="">全部状态</option>
                {productStatuses.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="listing-layout">
            <aside className="surface listing-picker" aria-label="待整理商品">
              {visible.length ? (
                visible.map((item) => (
                  <button
                    className={product?.id === item.id ? "selected" : ""}
                    key={item.id}
                    onClick={() => selectProduct(item.id)}
                  >
                    <strong>{item.name}</strong>
                    <span>
                      {item.status}
                      <b>{formatMoney(item.price)}</b>
                    </span>
                  </button>
                ))
              ) : (
                <p className="listing-help">
                  没有匹配的商品，试试其他筛选条件。
                </p>
              )}
            </aside>
            {product && (
              <ListingEditor
                key={product.id}
                product={product}
                onDirtyChange={setEditorDirty}
              />
            )}
          </div>
        </>
      )}
    </>
  );
}
