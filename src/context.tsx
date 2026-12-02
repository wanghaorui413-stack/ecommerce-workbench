import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { emptyData, validateData, type AppData } from "./domain";
import { createDemoData } from "./demo";
import { loadData, persistData } from "./storage";
export type PageId =
  "overview" | "products" | "listing" | "orders" | "inventory" | "data";
interface Workspace {
  data: AppData;
  commit: (next: AppData) => boolean;
  recover: (next: AppData) => boolean;
  loadError: boolean;
  demo: boolean;
  setDemo: (v: boolean) => void;
  error: string;
  notice: string;
  notify: (s: string) => void;
  page: PageId;
  navigate: (p: PageId, filter?: string) => void;
  filter: string;
  setGuard: (guard: (() => boolean) | null) => void;
  registerGuard: (guard: () => boolean) => () => void;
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
    [sample, setSample] = useState<AppData>(createDemoData),
    [loadError, setLoadError] = useState(Boolean(initial.error));
  const [demo, setDemoState] = useState(false),
    [error, setError] = useState(initial.error),
    [notice, notify] = useState(""),
    [page, setPage] = useState<PageId>("overview"),
    [filter, setFilter] = useState("");
  const guard = useRef<(() => boolean) | null>(null);
  const panelGuards = useRef(new Set<() => boolean>());
  const registerGuard = useCallback((g: () => boolean) => {
    panelGuards.current.add(g);
    return () => {
      panelGuards.current.delete(g);
    };
  }, []);
  const canLeave = () =>
    (!guard.current || guard.current()) &&
    [...panelGuards.current].every((check) => check());
  const setGuard = useCallback((g: (() => boolean) | null) => {
    guard.current = g;
  }, []);
  const commit = (next: AppData) => {
    try {
      if (demo) {
        validateData(next);
        setSample(next);
      } else {
        if (loadError)
          throw Error(
            "原始数据读取失败，请到数据管理导出原始记录后，使用有效备份恢复。",
          );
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
  // Only the explicitly confirmed backup-recovery flow calls this operation.
  const recover = (next: AppData) => {
    try {
      if (demo) throw Error("请先退出演示模式再恢复真实数据");
      persistData(window.localStorage, next);
      setReal(next);
      setLoadError(false);
      setError("");
      return true;
    } catch (e) {
      setError(
        "恢复失败：" +
          (e instanceof Error ? e.message : "请检查浏览器存储空间"),
      );
      return false;
    }
  };
  const navigate = (p: PageId, f = "") => {
    if (!canLeave()) return;
    setPage(p);
    setFilter(f);
    notify("");
  };
  const setDemo = (v: boolean) => {
    if (!canLeave()) return;
    setDemoState(v);
    notify("");
  };
  return (
    <Context.Provider
      value={{
        data: demo ? sample : real,
        commit,
        recover,
        loadError,
        demo,
        setDemo,
        error,
        notice,
        notify,
        page,
        navigate,
        filter,
        setGuard,
        registerGuard,
      }}
    >
      {children}
    </Context.Provider>
  );
}
