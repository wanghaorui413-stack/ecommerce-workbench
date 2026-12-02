import { BackupPanel } from "./BackupPanel";
import { ProductImportPanel } from "./ProductImportPanel";
import { OrderImportPanel } from "./OrderImportPanel";
import { useWorkspace } from "./context";
import "./data.css";

export function DataPage() {
  const { data } = useWorkspace();
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>数据管理</h2>
          <p>有序导入，定期备份，让每一份经营记录都有着落。</p>
        </div>
        <span className="badge">仅当前浏览器</span>
      </div>
      <section className="data-summary" aria-label="当前数据">
        <div>
          <span>商品记录</span>
          <strong>
            {data.products.length}
            <small> 件</small>
          </strong>
        </div>
        <div>
          <span>订单记录</span>
          <strong>
            {data.orders.length}
            <small> 笔</small>
          </strong>
        </div>
        <p>
          数据不会自动跨设备同步。更换设备或清理浏览器数据前，请导出完整备份。
        </p>
      </section>
      <div className="data-panels">
        <ProductImportPanel />
        <OrderImportPanel />
        <BackupPanel />
      </div>
    </>
  );
}
