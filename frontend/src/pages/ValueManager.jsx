import React, { useEffect, useState } from "react";
import { getAdminValues, renameValue } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem", color: "var(--c-text)" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  section: { marginBottom: "2.5rem" },
  sectionTitle: { fontSize: "1.05rem", fontWeight: 700, color: "var(--c-text)", marginBottom: "0.75rem" },
  chips: { display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" },
  chip: (active) => ({
    padding: "0.35rem 0.9rem", borderRadius: "999px", fontSize: "0.8rem", fontWeight: 600,
    cursor: "pointer", border: `1.5px solid ${active ? "var(--c-accent)" : "var(--c-border)"}`,
    background: active ? "var(--c-accent)" : "var(--c-tag-bg, var(--c-surface))",
    color: active ? "#fff" : "var(--c-tag-text, var(--c-text))",
    transition: "all 0.15s",
  }),
  renameBox: {
    background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "12px",
    padding: "1rem", display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap",
    marginTop: "0.25rem",
  },
  renameLead: { fontSize: "0.875rem", color: "var(--c-text-muted)", whiteSpace: "nowrap" },
  input: {
    padding: "0.5rem 0.9rem", border: "1.5px solid var(--c-border)", borderRadius: "8px",
    fontSize: "0.875rem", background: "var(--c-input-bg)", color: "var(--c-text)", flex: 1, minWidth: "150px",
  },
  saveBtn: {
    padding: "0.5rem 1.1rem", background: "var(--c-accent)", color: "#fff", border: "none",
    borderRadius: "999px", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer",
  },
  cancelBtn: {
    padding: "0.5rem 1rem", background: "transparent", border: "1.5px solid var(--c-border)",
    borderRadius: "999px", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", color: "var(--c-text-muted)",
  },
  success: { color: "#2e7d32", fontSize: "0.85rem" },
  error: { color: "#c0392b", fontSize: "0.85rem" },
  empty: { color: "var(--c-text-faint)", fontSize: "0.875rem" },
};

function ValueSection({ title, field, values, onRenameSuccess }) {
  const [active, setActive] = useState(null);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  function openChip(val) {
    setActive(val);
    setNewName(val);
    setMsg({ type: "", text: "" });
  }

  function cancel() {
    setActive(null);
    setNewName("");
    setMsg({ type: "", text: "" });
  }

  async function save() {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === active) { cancel(); return; }
    setSaving(true);
    setMsg({ type: "", text: "" });
    try {
      const result = await renameValue(field, active, trimmed);
      setMsg({ type: "success", text: `Updated ${result.updated} recipe${result.updated !== 1 ? "s" : ""}` });
      setActive(null);
      onRenameSuccess();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={S.section}>
      <div style={S.sectionTitle}>{title}</div>
      {values.length === 0 ? (
        <p style={S.empty}>No values yet</p>
      ) : (
        <div style={S.chips}>
          {values.map((v) => (
            <button
              key={v}
              style={S.chip(active === v)}
              onClick={() => (active === v ? cancel() : openChip(v))}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      {active && (
        <div style={S.renameBox}>
          <span style={S.renameLead}>Rename &ldquo;{active}&rdquo; to:</span>
          <input
            style={S.input}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") cancel(); }}
            autoFocus
          />
          <button style={S.saveBtn} onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          <button style={S.cancelBtn} onClick={cancel}>Cancel</button>
          {msg.text && <span style={msg.type === "success" ? S.success : S.error}>{msg.text}</span>}
        </div>
      )}
    </div>
  );
}

export default function ValueManager() {
  const [values, setValues] = useState({ tags: [], cuisines: [], inspired_from: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function load() {
    setLoading(true);
    getAdminValues()
      .then(setValues)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  if (loading) return <p style={{ color: "var(--c-text-muted)" }}>Loading…</p>;
  if (error) return <p style={{ color: "#c0392b" }}>{error}</p>;

  return (
    <div>
      <h1 style={S.heading}>Value Manager</h1>
      <p style={S.sub}>Click a value to rename it across all recipes.</p>
      <ValueSection title="Tags" field="tags" values={values.tags} onRenameSuccess={load} />
      <ValueSection title="Cuisine" field="cuisine" values={values.cuisines} onRenameSuccess={load} />
      <ValueSection title="Inspired By" field="inspired_from" values={values.inspired_from} onRenameSuccess={load} />
    </div>
  );
}
