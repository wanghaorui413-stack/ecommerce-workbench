import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useWorkspace } from "./context";
import { type AppData } from "./domain";
import {
  downloadBackup,
  downloadOriginal,
  MAX_BACKUP_BYTES,
  readBackup,
} from "./backup";
import "./backup.css";

export function BackupPanel() {
  const { data, recover, demo, notify, registerGuard, loadError } =
    useWorkspace();
  const [preview, setPreview] = useState<AppData | null>(null);
  const [fileName, setFileName] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  pending.current = preview !== null || busy;
  const generation = useRef(0);
  useEffect(() => {
    const unregister = registerGuard(
      () =>
        !pending.current ||
        window.confirm("备份尚未恢复，确定放弃本次预览吗？"),
    );
    const unload = (event: BeforeUnloadEvent) => {
      if (pending.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => {
      generation.current++;
      unregister();
      window.removeEventListener("beforeunload", unload);
    };
  }, []);
  useEffect(() => {
    generation.current++;
    setPreview(null);
    setConfirmed(false);
    setBusy(false);
    setError("");
  }, [demo]);
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || demo) return;
    const request = ++generation.current;
    setPreview(null);
    setConfirmed(false);
    setError("");
    setBusy(true);
    setFileName(file.name);
    try {
      if (file.size > MAX_BACKUP_BYTES) throw Error("备份文件不能超过 10 MB");
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(Error("文件读取失败，请重新选择"));
        reader.readAsText(file, "UTF-8");
      });
      const next = readBackup(text);
      if (generation.current === request) setPreview(next);
    } catch (e) {
      if (generation.current === request)
        setError(e instanceof Error ? e.message : "无法读取备份");
    } finally {
      if (generation.current === request) setBusy(false);
    }
  }
  function cancel() {
    generation.current++;
    setPreview(null);
    setConfirmed(false);
    setFileName("");
    setError("");
    setBusy(false);
  }
  function restore() {
    if (demo || !preview || !confirmed) return;
    if (recover(preview)) {
      cancel();
      notify("备份已恢复，当前浏览器记录已替换");
    } else setError("恢复失败，现有记录未替换。请检查保存错误后重试。");
  }
  function download() {
    try {
      if (loadError) {
        downloadOriginal();
      } else {
        downloadBackup(data);
      }
      setError("");
      notify("备份文件已生成，请妥善保存");
    } catch (e) {
      setError(e instanceof Error ? e.message : "导出失败，请重试");
    }
  }
  return (
    <section className="surface backup-panel" aria-labelledby="backup-heading">
      <header className="backup-heading">
        <div>
          <h3 id="backup-heading">完整备份与恢复</h3>
          <p>把经营记录带走，也为下一次安心留一份底稿。</p>
        </div>
        <span className="backup-format">JSON · 版本 1</span>
      </header>
      {demo ? (
        <div className="backup-disabled" role="status">
          演示模式不允许导出或恢复备份。请退出演示，回到真实工作空间后操作。
        </div>
      ) : (
        <>
          <div className="backup-options">
            {loadError && (
              <p role="alert">
                本地记录读取失败。请先导出原始存储文件留底，再选择有效备份恢复；原始文件可能需要人工修复。
              </p>
            )}
            <div>
              <h4>导出当前备份</h4>
              <p>
                包含全部商品、订单、库存及关联。图片仅保存链接，不包含图片文件。
              </p>
              <button onClick={download}>
                {loadError ? "导出原始存储文件" : "导出当前备份"}
              </button>
            </div>
            <div>
              <h4>从备份恢复</h4>
              <p>
                选择本工作台导出的 JSON 文件（不超过 10
                MB）。恢复将整库替换，不合并记录。
              </p>
              <label className="backup-file">
                选择备份文件
                <input
                  type="file"
                  accept=".json,application/json"
                  aria-label="选择备份文件"
                  disabled={busy}
                  onChange={choose}
                />
              </label>
            </div>
          </div>
          {busy && <p role="status">正在读取并校验备份…</p>}
          {error && (
            <p className="error banner" role="alert">
              {error}
            </p>
          )}
          {preview && (
            <div className="backup-preview">
              <h4>恢复预览</h4>
              <p className="backup-filename">{fileName}</p>
              <div className="backup-counts">
                <div>
                  <span>当前记录</span>
                  <strong>
                    {data.products.length} 件商品 · {data.orders.length} 笔订单
                  </strong>
                </div>
                <span aria-hidden="true">替换为</span>
                <div>
                  <span>备份记录</span>
                  <strong>
                    {preview.products.length} 件商品 · {preview.orders.length}{" "}
                    笔订单
                  </strong>
                </div>
              </div>
              <p>
                确认后，当前商品、订单和库存将被备份中的记录替换。建议先导出当前备份。
              </p>
              <button onClick={download}>
                先{loadError ? "导出原始存储文件" : "导出当前备份"}
              </button>
              <label className="backup-confirm">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                我了解恢复会替换全部当前记录，并已保留需要的数据。
              </label>
              <div className="backup-actions">
                <button onClick={cancel}>取消恢复</button>
                <button
                  className="primary"
                  disabled={!confirmed}
                  onClick={restore}
                >
                  确认替换并恢复
                </button>
              </div>
            </div>
          )}
          <p className="backup-note">
            记录仅在当前浏览器和当前站点可用。换设备、清理浏览器或更换站点前，请先导出备份。
          </p>
        </>
      )}
    </section>
  );
}
