import { createProduct, type AppData, type Product } from "./domain";

export function createDemoData(): AppData {
  const examples: Array<[string, number, number, Product["status"], number]> = [
    ["极简帆布托特包", 6900, 2400, "已上架", 36],
    ["手作陶瓷马克杯", 8900, 3800, "准备上架", 18],
    ["便携折叠收纳盒", 3900, 1200, "待评估", 0],
    ["原木桌面收纳盘", 5900, 2100, "准备上架", 24],
  ];
  const products = examples.map(
    ([name, price, purchase, status, inventory]) => ({
      ...createProduct({ name, sourceUrl: "", notes: "示例商品 · 仅供体验" }),
      price,
      costs: {
        purchase,
        shipping: 600,
        packaging: 200,
        platform: 300,
        promotion: 500,
      },
      status,
      inventory,
      title: name + "｜让日常多一点质感",
      sellingPoints: "简约设计，适合日常使用\n实用细节，轻松融入生活",
    }),
  );
  const date = new Date().toLocaleDateString("sv-SE");
  return {
    version: 1,
    products,
    orders: [
      {
        id: "DEMO-001",
        productId: products[0].id,
        productName: products[0].name,
        quantity: 2,
        totalAmount: 13800,
        date,
        status: "完成",
        notes: "演示订单",
      },
      {
        id: "DEMO-002",
        productId: products[0].id,
        productName: products[0].name,
        quantity: 1,
        totalAmount: 6900,
        date,
        status: "待发货",
        notes: "演示订单",
      },
      {
        id: "DEMO-003",
        productId: products[2].id,
        productName: products[2].name,
        quantity: 1,
        totalAmount: 3900,
        date,
        status: "退款",
        notes: "演示退款记录",
      },
    ],
  };
}
