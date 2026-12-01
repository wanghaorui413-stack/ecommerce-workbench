import { useWorkspace, type PageId } from "./context";
import { formatMoney } from "./domain";
import "./overview.css";

export function OverviewPage() {
  const { data, navigate } = useWorkspace();
  const pendingProducts = data.products.filter(
    (product) => product.status === "待评估",
  );
  const preparing = data.products.filter(
    (product) => product.status === "准备上架",
  );
  const pendingOrders = data.orders.filter(
    (order) => order.status === "待发货",
  );
  const completed = data.orders.filter((order) => order.status === "完成");
  const refunds = data.orders.filter((order) => order.status === "退款");
  const completedAmount = completed.reduce(
    (sum, order) => sum + order.totalAmount,
    0,
  );
  const refundAmount = refunds.reduce(
    (sum, order) => sum + order.totalAmount,
    0,
  );
  const date = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());
  const actions: {
    label: string;
    description: string;
    page: PageId;
    glyph: string;
  }[] = [
    {
      label: "寻找好商品",
      description: "记录货源，比较选品",
      page: "products",
      glyph: "◇",
    },
    {
      label: "准备上架",
      description: "整理标题、卖点与图片",
      page: "listing",
      glyph: "▤",
    },
    {
      label: "记录一笔订单",
      description: "跟进每一次成交",
      page: "orders",
      glyph: "▣",
    },
    {
      label: "维护库存",
      description: "手动更新可售数量",
      page: "inventory",
      glyph: "▥",
    },
  ];
  return (
    <>
      <div className="section-heading overview-heading">
        <div>
          <h2>经营概览</h2>
          <p>{date} · 每一步记录，都让生意更清楚。</p>
        </div>
        <button onClick={() => navigate("data")}>备份经营记录</button>
      </div>
      <section className="overview-welcome">
        <div>
          <span className="overview-eyebrow">把小生意，认真经营</span>
          <h3>今天，从一件值得卖的商品开始。</h3>
          <p>选好商品、准备上架、跟进成交。你的经营进度，都在这里。</p>
          <button className="primary" onClick={() => navigate("products")}>
            打开选品库
          </button>
        </div>
        <div className="overview-illustration" aria-hidden="true">
          <div className="overview-box">
            <span>拾</span>
          </div>
          <span className="overview-label">灵感 · 商品 · 生意</span>
        </div>
      </section>
      <div className="overview-section-label">
        <h3>待办事项</h3>
        <span>当前工作区 · 实时记录</span>
      </div>
      <section className="overview-kpis" aria-label="经营待办">
        <button
          className="surface overview-kpi"
          aria-label={`待评估商品 ${pendingProducts.length} 件`}
          onClick={() => navigate("products", "待评估")}
        >
          <span className="overview-kpi-icon">◇</span>
          <div>
            <span>待评估商品</span>
            <strong>
              {pendingProducts.length}
              <small>件</small>
            </strong>
            <p>筛选下一件好商品</p>
          </div>
        </button>
        <button
          className="surface overview-kpi"
          aria-label={`准备上架商品 ${preparing.length} 件`}
          onClick={() => navigate("listing", "准备上架")}
        >
          <span className="overview-kpi-icon orange">▤</span>
          <div>
            <span>准备上架商品</span>
            <strong>
              {preparing.length}
              <small>件</small>
            </strong>
            <p>完善资料，准备开卖</p>
          </div>
        </button>
        <button
          className="surface overview-kpi"
          aria-label={`待发货订单 ${pendingOrders.length} 笔`}
          onClick={() => navigate("orders", "待发货")}
        >
          <span className="overview-kpi-icon green">▣</span>
          <div>
            <span>待发货订单</span>
            <strong>
              {pendingOrders.length}
              <small>笔</small>
            </strong>
            <p>及时跟进每一笔成交</p>
          </div>
        </button>
      </section>
      <section className="overview-lower">
        <div className="surface overview-worklist">
          <div className="overview-card-heading">
            <h3>商品进度</h3>
            <button onClick={() => navigate("products")}>查看全部商品</button>
          </div>
          {!data.products.length ? (
            <div className="overview-empty">
              <span aria-hidden="true">◇</span>
              <h3>把第一个选品想法记下来</h3>
              <p>记录名称和货源，再逐步补齐成本与上架资料。</p>
              <button className="primary" onClick={() => navigate("products")}>
                添加第一个候选商品
              </button>
            </div>
          ) : (
            <ul>
              {[
                ...preparing,
                ...pendingProducts,
                ...data.products.filter(
                  (product) =>
                    product.status !== "准备上架" &&
                    product.status !== "待评估",
                ),
              ]
                .slice(0, 5)
                .map((product) => (
                  <li key={product.id}>
                    <span
                      className="overview-product-symbol"
                      aria-hidden="true"
                    >
                      ◇
                    </span>
                    <div>
                      <strong>{product.name}</strong>
                      <span>
                        {product.price === null
                          ? "售价待补充"
                          : formatMoney(product.price)}
                      </span>
                    </div>
                    <span className="badge">{product.status}</span>
                    <button
                      aria-label={`整理 ${product.name}`}
                      onClick={() =>
                        navigate(
                          product.status === "待评估" ? "products" : "listing",
                          product.status,
                        )
                      }
                    >
                      整理
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </div>
        <div className="surface overview-finance">
          <div className="overview-card-heading">
            <h3>成交记录</h3>
            <span>全量记录</span>
          </div>
          <p>仅统计当前工作区已记录的订单</p>
          <div className="overview-revenue">
            <span>已完成成交额</span>
            <strong aria-label="已完成成交额">
              {formatMoney(completedAmount)}
            </strong>
            <small>{completed.length} 笔已完成订单 · 按整单金额汇总</small>
          </div>
          <div className="overview-refund">
            <div>
              <span>退款记录</span>
              <strong>{refunds.length} 笔</strong>
            </div>
            <div>
              <span>退款记录金额</span>
              <strong aria-label="退款记录金额">
                {formatMoney(refundAmount)}
              </strong>
            </div>
          </div>
          <p className="overview-finance-note">
            退款记录不计入已完成成交额。记录金额不代表已结算退款；成交额也不等于实际净利润。
          </p>
          <button onClick={() => navigate("orders")}>查看订单明细</button>
        </div>
      </section>
      <div className="overview-section-label">
        <h3>常用操作</h3>
        <span>把经营流程串起来</span>
      </div>
      <section className="overview-shortcuts">
        {actions.map((action) => (
          <button
            key={action.page}
            className="surface"
            onClick={() => navigate(action.page)}
          >
            <span aria-hidden="true">{action.glyph}</span>
            <div>
              <strong>{action.label}</strong>
              <small>{action.description}</small>
            </div>
          </button>
        ))}
      </section>
    </>
  );
}
