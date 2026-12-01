import { costKeys, type Product } from "./domain";
export const costLabels = {
  purchase: "进货价",
  shipping: "运费",
  packaging: "包装费",
  platform: "平台费用",
  promotion: "推广费用",
};
export function parseMoney(text: string): number | null {
  const value = text.trim();
  if (!value) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw Error("金额须为非负数字，最多两位小数");
  const [whole, fraction = ""] = value.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) throw Error("金额过大");
  return cents;
}
export function estimateProfit(p: Product) {
  const missing = costKeys.filter((k) => p.costs[k] === null);
  const sum = costKeys.reduce((n, k) => n + (p.costs[k] ?? 0), 0);
  const amount = p.price === null ? null : p.price - sum;
  const complete = missing.length === 0 && p.price !== null;
  return {
    amount,
    complete,
    missing,
    margin: complete && p.price! > 0 ? (amount! / p.price!) * 100 : null,
  };
}
export function moneyInput(n: number | null) {
  return n === null ? "" : (n / 100).toFixed(2);
}
export type ProductSort =
  "default" | "price-asc" | "price-desc" | "profit-desc";
export function selectProducts(
  products: Product[],
  query: string,
  status: string,
  sort: ProductSort,
) {
  return products
    .filter(
      (p) =>
        (!status || p.status === status) &&
        `${p.name} ${p.id}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
    )
    .sort((a, b) => {
      if (sort === "profit-desc") {
        const x = estimateProfit(a),
          y = estimateProfit(b);
        if (x.complete !== y.complete) return x.complete ? -1 : 1;
        return x.complete ? (y.amount ?? 0) - (x.amount ?? 0) : 0;
      }
      if (sort.startsWith("price")) {
        if (a.price === null) return b.price === null ? 0 : 1;
        if (b.price === null) return -1;
        return sort === "price-asc" ? a.price - b.price : b.price - a.price;
      }
      return 0;
    });
}
