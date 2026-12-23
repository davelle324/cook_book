import React, { useState } from "react";
import { getOrphanedMedia, deleteOrphanedMedia } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem", color: "var(--c-text)" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  btnRow: { display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap", marginBottom: "1rem" },
  btn: (variant) => ({
    padding: "0.65rem 1.5rem", border: "none", borderRadius: "999px", fontWeight: 600,
    fontSize: "0.9rem", cursor: "pointer",
    background: variant === "danger" ? "#c0392b" : "var(--c-accent)",
    color: "#fff",
  }),
  ghostBtn: {
    padding: "0.65rem 1.25rem", border: "1.5px solid var(--c-border)", borderRadius: "999px",
    fontWeight: 600, fontSize: "0.9rem", cursor: "pointer",
    background: "transparent", color: "var(--c-text-muted)",
  },
  confirmLabel: { fontSize: "0.9rem", color: "var(--c-text-muted)" },
  panel: { background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "16px", padding: "1.5rem", marginTop: "0.5rem" },
  panelTitle: { fontWeight: 700, color: "var(--c-text)", marginBottom: "1rem", fontSize: "0.95rem" },
  fileTag: {
    display: "inline-block", fontSize: "0.82rem", color: "var(--c-text)", padding: "0.3rem 0.7rem",
    borderRadius: "6px", fontFamily: "monospace", background: "var(--c-border)",
    marginBottom: "0.4rem", marginRight: "0.4rem",
  },
  success: { color: "#2e7d32", background: "#f0faf0", border: "1px solid #b8ddb9", borderRadius: "8px", padding: "0.75rem 1rem", fontSize: "0.875rem" },
  error: { color: "#c0392b", background: "#fdf0f0", borderRadius: "8px", padding: "0.75rem 1rem", fontSize: "0.875rem" },
  clean: { color: "var(--c-text-muted)", fontSize: "0.9rem" },
};

export default function OrphanedMedia() {
  const [scanning, setScanning] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [result, setResult] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function scan() {
    setScanning(true);
    setMsg({ type: "", text: "" });
    setResult(null);
    setConfirmDelete(false);
    try {
      const data = await getOrphanedMedia();
      setResult(data);
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setScanning(false);
    }
  }

  async function doDelete() {
    setDeleting(true);
    setMsg({ type: "", text: "" });
    try {
      const data = await deleteOrphanedMedia();
      setMsg({ type: "success", text: `Deleted ${data.deleted} file${data.deleted !== 1 ? "s" : ""} from R2.` });
      setResult(null);
      setConfirmDelete(false);
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <h1 style={S.heading}>Orphaned Media</h1>
      <p style={S.sub}>Find and remove files in R2 storage that are no longer referenced by any recipe.</p>

      <div style={S.btnRow}>
        <button style={S.btn("primary")} onClick={scan} disabled={scanning || deleting}>
          {scanning ? "Scanning…" : "Scan R2"}
        </button>
        {result && result.count > 0 && !confirmDelete && (
          <button style={S.btn("danger")} onClick={() => setConfirmDelete(true)}>
            Delete {result.count} file{result.count !== 1 ? "s" : ""}
          </button>
        )}
        {confirmDelete && (
          <>
            <span style={S.confirmLabel}>Are you sure?</span>
            <button style={S.btn("danger")} onClick={doDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Yes, delete all"}
            </button>
            <button style={S.ghostBtn} onClick={() => setConfirmDelete(false)}>Cancel</button>
          </>
        )}
      </div>

      {msg.text && (
        <div style={msg.type === "success" ? S.success : S.error}>{msg.text}</div>
      )}

      {result && (
        <div style={S.panel}>
          {result.count === 0 ? (
            <p style={S.clean}>No orphaned files found — R2 is clean.</p>
          ) : (
            <>
              <div style={S.panelTitle}>{result.count} orphaned file{result.count !== 1 ? "s" : ""} found:</div>
              <div>
                {result.files.map((f) => (
                  <span key={f} style={S.fileTag}>{f}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
