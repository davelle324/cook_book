import React, { useEffect, useRef, useState } from "react";
import { getInspiredFrom } from "../api";

const S = {
  wrap: { display: "flex", flexDirection: "column", gap: "0.6rem" },
  chips: { display: "flex", flexWrap: "wrap", gap: "0.4rem" },
  chip: (selected) => ({
    padding: "0.3rem 0.85rem",
    borderRadius: "999px",
    border: `1.5px solid ${selected ? "var(--c-accent)" : "var(--c-border)"}`,
    background: selected ? "var(--c-accent)" : "var(--c-surface)",
    color: selected ? "#fff" : "var(--c-text-muted)",
    fontSize: "0.8rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.3rem",
  }),
  addBtn: {
    padding: "0.3rem 0.85rem",
    borderRadius: "999px",
    border: "1.5px dashed var(--c-border)",
    background: "transparent",
    color: "var(--c-text-muted)",
    fontSize: "0.8rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  newTagRow: { display: "flex", gap: "0.5rem", alignItems: "center" },
  input: {
    padding: "0.3rem 0.75rem",
    border: "1.5px solid var(--c-accent)",
    borderRadius: "999px",
    fontSize: "0.8rem",
    outline: "none",
    width: "160px",
    background: "var(--c-input-bg)",
    color: "var(--c-text)",
  },
  confirmBtn: {
    padding: "0.3rem 0.75rem",
    borderRadius: "999px",
    background: "var(--c-accent)",
    color: "#fff",
    border: "none",
    fontSize: "0.8rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  cancelBtn: {
    padding: "0.3rem 0.75rem",
    borderRadius: "999px",
    background: "transparent",
    color: "var(--c-text-muted)",
    border: "1.5px solid var(--c-border)",
    fontSize: "0.8rem",
    cursor: "pointer",
  },
};

export default function InspiredFromPicker({ value, onChange }) {
  const [existing, setExisting] = useState([]);
  const [adding, setAdding] = useState(false);
  const [newVal, setNewVal] = useState("");
  const inputRef = useRef(null);

  const selected = value ? value.split(",").map((v) => v.trim()).filter(Boolean) : [];

  useEffect(() => {
    getInspiredFrom().then(setExisting).catch(() => {});
  }, []);

  useEffect(() => {
    if (adding) inputRef.current?.focus();
  }, [adding]);

  function toggle(v) {
    const next = selected.includes(v)
      ? selected.filter((x) => x !== v)
      : [...selected, v];
    onChange(next.join(", "));
  }

  function confirmNew() {
    const v = newVal.trim();
    if (v && !selected.includes(v)) {
      const next = [...selected, v];
      onChange(next.join(", "));
      if (!existing.includes(v)) setExisting((prev) => [...prev, v].sort());
    }
    setNewVal("");
    setAdding(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") { e.preventDefault(); confirmNew(); }
    if (e.key === "Escape") { setAdding(false); setNewVal(""); }
  }

  const all = [...new Set([...existing, ...selected])].sort();

  return (
    <div style={S.wrap}>
      <div style={S.chips}>
        {all.map((v) => (
          <button key={v} type="button" style={S.chip(selected.includes(v))} onClick={() => toggle(v)}>
            {v}
            {selected.includes(v) && <span style={{ fontSize: "0.9rem", lineHeight: 1 }}>×</span>}
          </button>
        ))}

        {adding ? (
          <div style={S.newTagRow}>
            <input
              ref={inputRef}
              style={S.input}
              value={newVal}
              onChange={(e) => setNewVal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Bon Appétit…"
              maxLength={80}
            />
            <button type="button" style={S.confirmBtn} onClick={confirmNew}>Add</button>
            <button type="button" style={S.cancelBtn} onClick={() => { setAdding(false); setNewVal(""); }}>Cancel</button>
          </div>
        ) : (
          <button type="button" style={S.addBtn} onClick={() => setAdding(true)}>+ add source</button>
        )}
      </div>
    </div>
  );
}
