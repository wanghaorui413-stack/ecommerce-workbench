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
export function moneyInput(n: number | null): string {
  if (n === null) return "";
  const cents = BigInt(n),
    absolute = cents < 0n ? -cents : cents;
  return (
    (cents < 0n ? "-" : "") +
    String(absolute / 100n) +
    "." +
    String(absolute % 100n).padStart(2, "0")
  );
}
export function formatMoney(n: number | null): string {
  if (n === null) return "待补充";
  const text = moneyInput(n);
  const [whole, fraction] = text.split(".");
  const grouped = new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 0,
  }).format(BigInt(whole.replace("-", "")));
  return (n < 0 ? "-¥" : "¥") + grouped + "." + fraction;
}
