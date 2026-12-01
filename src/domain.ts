export const productStatuses = [
  "待评估",
  "准备上架",
  "已上架",
  "停售",
] as const;
export const orderStatuses = ["待发货", "已发货", "完成", "退款"] as const;
export type ProductStatus = (typeof productStatuses)[number];
export type OrderStatus = (typeof orderStatuses)[number];
export const costKeys = [
  "purchase",
  "shipping",
  "packaging",
  "platform",
  "promotion",
] as const;
export type Costs = Record<(typeof costKeys)[number], number | null>;
export interface Product {
  id: string;
  name: string;
  sourceUrl: string;
  notes: string;
  status: ProductStatus;
  price: number | null;
  costs: Costs;
  title: string;
  sellingPoints: string;
  imageUrls: string[];
  inventory: number | null;
}
export interface Order {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  totalAmount: number;
  date: string;
  status: OrderStatus;
  notes: string;
}
export interface AppData {
  version: 1;
  products: Product[];
  orders: Order[];
}
export const emptyData = (): AppData => ({
  version: 1,
  products: [],
  orders: [],
});
export function createProduct(
  input: Pick<Product, "name" | "sourceUrl" | "notes">,
): Product {
  return {
    id: crypto.randomUUID(),
    ...input,
    name: input.name.trim(),
    status: "待评估",
    price: null,
    costs: {
      purchase: null,
      shipping: null,
      packaging: null,
      platform: null,
      promotion: null,
    },
    title: "",
    sellingPoints: "",
    imageUrls: [],
    inventory: null,
  };
}
export function safeUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
export const formatMoney = (value: number | null) =>
  value === null
    ? "待补充"
    : new Intl.NumberFormat("zh-CN", {
        style: "currency",
        currency: "CNY",
      }).format(value / 100);
const integer = (n: unknown) =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const nullableInteger = (n: unknown) => n === null || integer(n);
export function validateData(value: unknown): AppData {
  if (!value || typeof value !== "object") throw Error("数据格式无效");
  const d = value as AppData;
  if (d.version !== 1 || !Array.isArray(d.products) || !Array.isArray(d.orders))
    throw Error("数据版本或记录格式无效");
  const ids = new Set<string>();
  for (const p of d.products) {
    if (
      !p ||
      typeof p.id !== "string" ||
      !p.id ||
      ids.has(p.id) ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      !productStatuses.includes(p.status) ||
      !nullableInteger(p.price) ||
      !nullableInteger(p.inventory) ||
      !p.costs ||
      costKeys.some((k) => !nullableInteger(p.costs[k])) ||
      ["sourceUrl", "notes", "title", "sellingPoints"].some(
        (k) => typeof p[k as keyof Product] !== "string",
      ) ||
      !Array.isArray(p.imageUrls) ||
      p.imageUrls.some((u) => typeof u !== "string" || !safeUrl(u))
    )
      throw Error("商品记录无效或编号重复");
    ids.add(p.id);
  }
  const orderIds = new Set<string>();
  for (const o of d.orders) {
    if (
      !o ||
      typeof o.id !== "string" ||
      !o.id ||
      orderIds.has(o.id) ||
      !ids.has(o.productId) ||
      typeof o.productName !== "string" ||
      !o.productName.trim() ||
      !integer(o.quantity) ||
      o.quantity < 1 ||
      !integer(o.totalAmount) ||
      !orderStatuses.includes(o.status) ||
      typeof o.notes !== "string" ||
      typeof o.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(o.date) ||
      new Date(o.date + "T00:00:00Z").toISOString().slice(0, 10) !== o.date
    )
      throw Error("订单记录无效或商品关联缺失");
    orderIds.add(o.id);
  }
  return d;
}
