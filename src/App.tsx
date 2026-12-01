import { WorkspaceProvider, useWorkspace, type PageId } from "./context";
import { ProductsPage } from "./ProductsPage";
import { ListingPage } from "./ListingPage";
import { OrdersPage } from "./OrdersPage";
import { InventoryPage } from "./InventoryPage";
import { OverviewPage } from "./OverviewPage";
import { Icon } from "./Icon";
const navigation: { id: PageId; label: string; icon: string }[] = [
  { id: "overview", label: "经营概览", icon: "▦" },
  { id: "products", label: "选品库", icon: "◇" },
  { id: "listing", label: "上架准备", icon: "▤" },
  { id: "orders", label: "订单管理", icon: "▣" },
  { id: "inventory", label: "库存管理", icon: "▥" },
  { id: "data", label: "数据管理", icon: "⊞" },
];
function Shell() {
  const { page, navigate, demo, setDemo, error, notice } = useWorkspace();
  return (
    <div className="app">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(e) => e.preventDefault()}>
          <span className="brand-mark">拾</span>
          <span>
            拾货<small>商家工作台</small>
          </span>
        </a>
        <div className="nav-label">我的生意</div>
        <nav aria-label="工作台导航">
          {navigation.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? "nav-item active" : "nav-item"}
              aria-current={page === n.id ? "page" : undefined}
              onClick={() => navigate(n.id)}
            >
              <Icon name={n.id} />
              {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="avatar">我</span>
          <div>
            个人工作空间<small>专注每一笔小生意</small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>
            工作空间 <span className="slash">/</span>{" "}
            {navigation.find((n) => n.id === page)?.label}
          </span>
          <div>
            <span className="local-tag">本机存储</span>
            <button onClick={() => setDemo(!demo)}>
              {demo ? "退出演示" : "体验示例"}
            </button>
          </div>
        </header>
        <main>
          {demo && (
            <div className="demo-banner">
              演示模式 · 示例与真实数据完全分开，退出即可回到你的工作台。
            </div>
          )}
          {error && (
            <div className="error banner" role="alert">
              {error}
            </div>
          )}
          {notice && (
            <div className="notice banner" role="status">
              {notice}
            </div>
          )}
          <div className="page-eyebrow">SHIHUO WORKSPACE</div>
          {page === "overview" ? (
            <OverviewPage />
          ) : page === "products" ? (
            <ProductsPage />
          ) : page === "listing" ? (
            <ListingPage />
          ) : page === "orders" ? (
            <OrdersPage />
          ) : page === "inventory" ? (
            <InventoryPage />
          ) : (
            <div className="surface empty">
              <h2>{navigation.find((n) => n.id === page)?.label}</h2>
              <p>此模块正在建设中。你现在可以先记录候选商品。</p>
              <button onClick={() => navigate("products")}>前往选品库</button>
            </div>
          )}
          <div className="workspace-note">
            记录每一步，让经营更有底气。
            <span>数据仅保存在当前浏览器，请定期备份。</span>
          </div>
        </main>
      </div>
    </div>
  );
}
export default function App() {
  return (
    <WorkspaceProvider>
      <Shell />
    </WorkspaceProvider>
  );
}
