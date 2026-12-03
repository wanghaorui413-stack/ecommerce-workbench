import { costKeys, type Product } from "./domain";
export const costLabels = {
  purchase: "进货价",
  shipping: "运费",
  packaging: "包装费",
  platform: "平台费用",
  promotion: "推广费用",
};
export { parseMoney, moneyInput } from "./money";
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
