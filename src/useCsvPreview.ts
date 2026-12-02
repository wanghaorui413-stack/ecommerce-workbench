import { useEffect, useRef, useState } from "react";
import { useWorkspace } from "./context";
import { readCsvFile, type ImportPreview } from "./csv";
export function useCsvPreview<T>(
  noun: string,
  disabled: boolean,
  validate: (text: string) => ImportPreview<T>,
) {
  const { registerGuard } = useWorkspace();
  const [source, setSource] = useState(""),
    [preview, setPreview] = useState<ImportPreview<T> | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const pending = useRef(false),
    generation = useRef(0);
  pending.current = !!source || busy;
  useEffect(() => {
    const unregister = registerGuard(
      () =>
        !pending.current ||
        window.confirm(noun + "导入尚未确认，确定放弃预览吗？"),
    );
    const unload = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => {
      generation.current++;
      unregister();
      window.removeEventListener("beforeunload", unload);
    };
  }, [registerGuard, noun]);
  useEffect(() => {
    generation.current++;
    setSource("");
    setPreview(null);
    setBusy(false);
    setError("");
  }, [disabled]);
  async function read(file: File | undefined) {
    if (!file || disabled) return;
    if (source && !window.confirm("替换当前" + noun + "导入预览吗？")) return;
    const token = ++generation.current;
    setBusy(true);
    setSource("");
    setPreview(null);
    setError("");
    try {
      const text = await readCsvFile(file);
      const result = validate(text);
      if (token === generation.current) {
        setSource(text);
        setPreview(result);
      }
    } catch (e) {
      if (token === generation.current)
        setError(e instanceof Error ? e.message : "读取失败");
    } finally {
      if (token === generation.current) setBusy(false);
    }
  }
  function clear() {
    if (source && !window.confirm("放弃当前" + noun + "导入预览吗？")) return;
    generation.current++;
    setSource("");
    setPreview(null);
    setError("");
    setBusy(false);
  }
  return {
    source,
    setSource,
    preview,
    setPreview,
    error,
    setError,
    busy,
    read,
    clear,
  };
}
