import { createContext, useContext, useState, type ReactNode } from "react";
import { createProduct, emptyData, type AppData } from "./domain";
import { loadData, persistData } from "./storage";
export type PageId =
  "overview" | "products" | "listing" | "orders" | "inventory" | "data";
interface Workspace {
  data: AppData;
  commit: (next: AppData) => boolean;
  demo: boolean;
  setDemo: (v: boolean) => void;
  error: string;
  notice: string;
  notify: (s: string) => void;
  page: PageId;
  navigate: (p: PageId, filter?: string) => void;
  filter: string;
  setGuard: (guard: (() => boolean) | null) => void;
}
const Context = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw Error("WorkspaceProvider is required");
  return value;
}
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => {
    try {
      return { data: loadData(window.localStorage), error: "" };
    } catch {
      return {
        data: emptyData(),
        error:
          "无法读取本地数据。原记录未改动，请先备份原始数据或检查浏览器存储设置。",
      };
    }
  });
  const [real, setReal] = useState(initial.data),
    [sample, setSample] = useState<AppData>(() => ({
      version: 1,
      orders: [],
      products: ["极简帆布托特包", "手作陶瓷马克杯", "便携折叠收纳盒"].map(
        (name) =>
          createProduct({ name, sourceUrl: "", notes: "示例商品 · 仅供体验" }),
      ),
    }));
  const [demo, setDemoState] = useState(false),
    [error, setError] = useState(initial.error),
    [notice, notify] = useState(""),
    [page, setPage] = useState<PageId>("products"),
    [filter, setFilter] = useState("");
  const [guard, setGuardState] = useState<(() => boolean) | null>(null);
  const setGuard = (g: (() => boolean) | null) => setGuardState(() => g);
  const commit = (next: AppData) => {
    try {
      if (demo) {
        setSample(next);
      } else {
        if (initial.error) throw Error(initial.error);
        persistData(window.localStorage, next);
        setReal(next);
      }
      setError("");
      return true;
    } catch (e) {
      setError(
        "保存失败：" +
          (e instanceof Error ? e.message : "请检查浏览器存储空间"),
      );
      return false;
    }
  };
  const navigate = (p: PageId, f = "") => {
    if (guard && !guard()) return;
    setPage(p);
    setFilter(f);
    notify("");
  };
  const setDemo = (v: boolean) => {
    if (guard && !guard()) return;
    setDemoState(v);
    notify("");
  };
  return (
    <Context.Provider
      value={{
        data: demo ? sample : real,
        commit,
        demo,
        setDemo,
        error,
        notice,
        notify,
        page,
        navigate,
        filter,
        setGuard,
      }}
    >
      {children}
    </Context.Provider>
  );
}
