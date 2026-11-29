import React, { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  Plus,
  DownloadSimple,
  Trash,
  Eye,
  X,
  CheckCircle,
  ArrowClockwise,
  Check,
  UploadSimple,
} from "@phosphor-icons/react";
import "./hero-benefits.css";
import "./upload-states.css";
import { zip } from "fflate";
const size = (n) =>
  n == null
    ? "—"
    : n < 1000000
      ? `${(n / 1000).toFixed(0)} KB`
      : `${(n / 1000000).toFixed(2)} MB`;
const save = (blob, name) => {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
};
export function App() {
  const [items, setItems] = useState([]),
    [notice, setNotice] = useState(""),
    [drag, setDrag] = useState(false),
    [preview, setPreview] = useState(null),
    [packing, setPacking] = useState(false);
  const input = useRef(),
    worker = useRef(),
    active = useRef(null),
    itemsRef = useRef([]);
  const update = (id, data) =>
    setItems((old) => old.map((i) => (i.id === id ? { ...i, ...data } : i)));
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => {
    const w = new Worker(new URL("./compress.worker.js", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onmessage = ({ data }) => {
      if (data.progress) {
        update(data.id, { progress: data.progress });
        return;
      }
      active.current = null;
      if (data.error) {
        update(data.id, { status: "error", error: data.error });
        return;
      }
      setItems((old) => {
        if (!old.some((i) => i.id === data.id)) return old;
        const output = URL.createObjectURL(data.blob);
        return old.map((i) =>
          i.id === data.id
            ? {
                ...i,
                status: "done",
                blob: data.blob,
                output,
                skipped: data.skipped,
                width: data.width,
                height: data.height,
                originalWidth: data.originalWidth,
                originalHeight: data.originalHeight,
              }
            : i,
        );
      });
    };
    w.onerror = () => {
      const id = active.current;
      active.current = null;
      if (id) update(id, { status: "error", error: "处理失败，请重试" });
    };
    return () => {
      w.terminate();
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.url);
        if (item.output) URL.revokeObjectURL(item.output);
      }
    };
  }, []);
  useEffect(() => {
    if (active.current) return;
    const next = items.find((i) => i.status === "waiting");
    if (next) {
      active.current = next.id;
      update(next.id, { status: "working", progress: 5 });
      worker.current.postMessage({ id: next.id, file: next.file });
    }
  }, [items]);
  const add = (files) => {
    const incoming = Array.from(files);
    setItems((old) => {
      const remaining = 100 - old.length;
      if (incoming.length > remaining)
        setNotice("每批最多 100 张，超出的文件未添加。");
      return [
        ...old,
        ...incoming.slice(0, remaining).map((file) => ({
          id: crypto.randomUUID(),
          file,
          url: URL.createObjectURL(file),
          selected: true,
          status: "waiting",
        })),
      ];
    });
  };
  useEffect(() => {
    const paste = (e) => {
      const files = [...e.clipboardData.items]
        .filter((i) => i.kind === "file")
        .map((i) => i.getAsFile())
        .filter(Boolean);
      if (files.length) {
        e.preventDefault();
        add(files);
      }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") setPreview(null);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  const remove = (ids) => {
    setItems((old) =>
      old.filter((i) => {
        if (!ids.includes(i.id)) return true;
        URL.revokeObjectURL(i.url);
        if (i.output) URL.revokeObjectURL(i.output);
        return false;
      }),
    );
    setPreview(null);
  };
  const done = items.filter((i) => i.status === "done"),
    selected = done.filter((i) => i.selected),
    before = done.reduce((s, i) => s + i.file.size, 0),
    after = done.reduce((s, i) => s + i.blob.size, 0),
    percent = before ? Math.round((1 - after / before) * 100) : 0;
  const download = async () => {
    if (!selected.length) return;
    setPacking(true);
    try {
      const entries = {},
        used = new Set();
      for (const i of selected) {
        const base = i.file.name.replace(/[/\\]/g, "_");
        let name = base,
          n = 2;
        while (used.has(name.toLowerCase())) {
          const dot = base.lastIndexOf(".");
          name =
            dot > 0
              ? `${base.slice(0, dot)} (${n++})${base.slice(dot)}`
              : `${base} (${n++})`;
        }
        used.add(name.toLowerCase());
        entries[name] = new Uint8Array(await i.blob.arrayBuffer());
      }
      zip(entries, { level: 0 }, (err, data) => {
        setPacking(false);
        if (err) setNotice("打包失败，请重试。");
        else save(new Blob([data], { type: "application/zip" }), "轻压图.zip");
      });
    } catch {
      setPacking(false);
      setNotice("下载失败，请重试。");
    }
  };
  return (
    <>
      <main>
        <section className={`hero ${items.length ? "hero-with-items" : ""}`}>
          <h1>批量压缩图片，清晰不打折</h1>
          <ul className="hero-benefits" aria-label="网站特点">
            <li>
              <Check size={16} weight="bold" aria-hidden="true" />
              免费使用
            </li>
            <li>
              <Check size={16} weight="bold" aria-hidden="true" />
              无需注册
            </li>
            <li>
              <Check size={16} weight="bold" aria-hidden="true" />
              支持批量
            </li>
            <li>
              <Check size={16} weight="bold" aria-hidden="true" />
              支持JPG、PNG、WebP
            </li>
          </ul>
        </section>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
        {!items.length ? (
          <section
            className={`upload upload-empty ${drag ? "drag" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              add(e.dataTransfer.files);
            }}
          >
            <span className="upload-icon-shell">
              <UploadSimple size={36} weight="regular" />
            </span>
            <h2>拖放图片到这里</h2>
            <p className="upload-subtitle">
              或从设备中选择图片，也可以直接粘贴
            </p>
            <button className="primary" onClick={() => input.current.click()}>
              选择图片
            </button>
            <span className="upload-meta">
              JPG · PNG · WebP　每批最多 100 张　默认压缩至 ≤ 1 MB
            </span>
            <span className="upload-privacy">
              <ShieldCheck size={17} />
              图片仅在本地浏览器处理
            </span>
          </section>
        ) : (
          <>
            <section className="selection-summary">
              <h2>已选择 {items.length} 张图片</h2>
              <p>图片已自动进入压缩队列，完成后可批量下载</p>
            </section>
            {notice && (
              <div role="alert" className="notice">
                {notice}
                <button aria-label="关闭提示" onClick={() => setNotice("")}>
                  <X />
                </button>
              </div>
            )}
            <div className="toolbar">
              <div className="toolbar-selection">
                <label>
                  <input
                    type="checkbox"
                    aria-label="全选图片"
                    checked={items.every((i) => i.selected)}
                    onChange={(e) =>
                      setItems((old) =>
                        old.map((i) => ({ ...i, selected: e.target.checked })),
                      )
                    }
                  />
                  全选{" "}
                  <span>
                    ({items.filter((i) => i.selected).length}/{items.length})
                  </span>
                </label>
                <span className="divider" />
              </div>
              <div className="list-toolbar-actions">
                <button
                  className="toolbar-add"
                  onClick={() => input.current.click()}
                >
                  <Plus size={17} weight="bold" />
                  继续添加图片
                </button>
                <button
                  className="toolbar-clear"
                  onClick={() => {
                    remove(items.map((i) => i.id));
                    setNotice("");
                  }}
                >
                  <Trash size={17} />
                  清空列表
                </button>
              </div>
            </div>
            <div className="table">
              <div className="table-head row">
                <span />
                <span>文件名 / 尺寸</span>
                <span>原始大小</span>
                <span>压缩后大小</span>
                <span>节省率</span>
                <span>状态</span>
                <span>操作</span>
              </div>
              {items.map((i) => (
                <div className="row file-row" key={i.id}>
                  <input
                    type="checkbox"
                    aria-label={`选择 ${i.file.name}`}
                    checked={i.selected}
                    onChange={(e) =>
                      update(i.id, { selected: e.target.checked })
                    }
                  />
                  <div className="file">
                    <img
                      src={i.url}
                      alt=""
                      onError={(e) =>
                        (e.currentTarget.style.visibility = "hidden")
                      }
                    />
                    <div>
                      <strong title={i.file.name}>{i.file.name}</strong>
                      <small>
                        {i.width
                          ? `${i.width} × ${i.height}${i.width !== i.originalWidth || i.height !== i.originalHeight ? " · 已缩小尺寸" : ""}`
                          : i.status === "error"
                            ? "无法读取图片"
                            : "正在读取尺寸"}
                      </small>
                    </div>
                  </div>
                  <span className="original">{size(i.file.size)}</span>
                  <span className="output">{size(i.blob?.size)}</span>
                  <span className="saving">
                    {i.blob
                      ? `${Math.round((1 - i.blob.size / i.file.size) * 100)}%`
                      : "—"}
                  </span>
                  <div className="status">
                    {i.status === "done" ? (
                      <span className="success">
                        <CheckCircle weight="fill" size={16} />
                        {i.skipped ? "无需压缩" : "压缩已完成"}
                      </span>
                    ) : i.status === "error" ? (
                      <span className="error" title={i.error}>
                        {i.error}
                        <button
                          aria-label={`重试 ${i.file.name}`}
                          onClick={() =>
                            update(i.id, { status: "waiting", error: null })
                          }
                        >
                          <ArrowClockwise />
                        </button>
                      </span>
                    ) : i.status === "working" ? (
                      <>
                        <progress max="100" value={i.progress} />
                        <small>压缩中</small>
                      </>
                    ) : (
                      <small>等待处理</small>
                    )}
                  </div>
                  <div className="actions">
                    <button
                      disabled={!i.blob}
                      aria-label={`预览 ${i.file.name}`}
                      onClick={() => setPreview(i)}
                    >
                      <Eye size={20} />
                    </button>
                    <button
                      disabled={!i.blob}
                      aria-label={`下载 ${i.file.name}`}
                      onClick={() => save(i.blob, i.file.name)}
                    >
                      <DownloadSimple size={19} />
                    </button>
                    <button
                      aria-label={`移除 ${i.file.name}`}
                      onClick={() => remove([i.id])}
                    >
                      <Trash size={19} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="footnote">
              <ShieldCheck size={14} />
              图片始终保留在你的设备上，关闭页面后自动释放。
            </p>
          </>
        )}
      </main>
      {items.length > 0 && (
        <footer>
          <div className="summary">
            <span>
              已完成 {done.length} / {items.length} 张
            </span>
            <strong>
              {size(before)} <span>→</span> {size(after)}
            </strong>
            <span className="saving">节省 {percent}%</span>
          </div>
          <div className="footer-actions">
            <button
              className="primary"
              disabled={!selected.length || packing}
              onClick={download}
            >
              <DownloadSimple size={19} />
              {packing ? "正在打包…" : "下载全部"}
            </button>
          </div>
        </footer>
      )}
      {preview && (
        <div className="overlay" onClick={() => setPreview(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="图片压缩前后预览"
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-title">
              <h2>{preview.file.name}</h2>
              <button
                autoFocus
                aria-label="关闭预览"
                onClick={() => setPreview(null)}
              >
                <X size={24} />
              </button>
            </div>
            <div className="compare">
              <figure>
                <img src={preview.url} />
                <figcaption>
                  原图 · {size(preview.file.size)} · {preview.originalWidth} ×{" "}
                  {preview.originalHeight}
                </figcaption>
              </figure>
              <figure>
                <img src={preview.output} />
                <figcaption>
                  压缩后 · {size(preview.blob.size)} · {preview.width} ×{" "}
                  {preview.height}
                </figcaption>
              </figure>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
