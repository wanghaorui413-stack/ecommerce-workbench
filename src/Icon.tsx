const paths: Record<string, string> = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  products: "m3 12 9-9 9 9-9 9z M9 12h6 M12 9v6",
  listing: "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  orders: "M5 6h14v15H5z M9 6V3h6v3 M8 11h8 M8 15h5",
  inventory: "m3 7 9-4 9 4v11l-9 4-9-4z M3 7l9 4 9-4 M12 11v11",
  data: "M12 3c-5 0-9 2-9 4s4 4 9 4 9-2 9-4-4-4-9-4z M3 7v5c0 2 4 4 9 4s9-2 9-4V7 M3 12v5c0 2 4 4 9 4s9-2 9-4v-5",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.products} />
    </svg>
  );
}
