import React, { useEffect, useRef, useState } from "react";
import { getTags } from "../api";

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
    width: "140px",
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

export default function TagPicker({ value, onChange }) {
  const [existingTags, setExistingTags] = useState([]);
  const [adding, setAdding] = useState(false);
  const [newTag, setNewTag] = useState("");
  const inputRef = useRef(null);

  const selected = value ? value.split(",").map((t) => t.trim()).filter(Boolean) : [];

  useEffect(() => {
    getTags().then(setExistingTags).catch(() => {});
  }, []);

  useEffect(() => {
    if (adding) inputRef.current?.focus();
  }, [adding]);

  function toggle(tag) {
    const next = selected.includes(tag)
      ? selected.filter((t) => t !== tag)
      : [...selected, tag];
    onChange(next.join(", "));
  }

  function confirmNew() {
    const t = newTag.trim();
    if (t && !selected.includes(t)) {
      const next = [...selected, t];
      onChange(next.join(", "));
      if (!existingTags.includes(t)) setExistingTags((prev) => [...prev, t].sort());
    }
    setNewTag("");
    setAdding(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") { e.preventDefault(); confirmNew(); }
    if (e.key === "Escape") { setAdding(false); setNewTag(""); }
  }

  const allTags = [...new Set([...existingTags, ...selected])].sort();

  return (
    <div style={S.wrap}>
      <div style={S.chips}>
        {allTags.map((t) => (
          <button key={t} type="button" style={S.chip(selected.includes(t))} onClick={() => toggle(t)}>
            {t}
            {selected.includes(t) && <span style={{ fontSize: "0.9rem", lineHeight: 1 }}>×</span>}
          </button>
        ))}

        {adding ? (
          <div style={S.newTagRow}>
            <input
              ref={inputRef}
              style={S.input}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="New tag…"
              maxLength={40}
            />
            <button type="button" style={S.confirmBtn} onClick={confirmNew}>Add</button>
            <button type="button" style={S.cancelBtn} onClick={() => { setAdding(false); setNewTag(""); }}>Cancel</button>
          </div>
        ) : (
          <button type="button" style={S.addBtn} onClick={() => setAdding(true)}>+ new tag</button>
        )}
      </div>
    </div>
  );
}
