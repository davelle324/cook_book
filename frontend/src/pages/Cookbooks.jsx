import React, { useEffect, useState } from "react";
import { getCookbooks, createCookbook, updateCookbook, deleteCookbook } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  grid: { display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2.5rem" },
  card: {
    background: "var(--c-surface)", borderRadius: "12px", padding: "1rem 1.25rem",
    boxShadow: "0 1px 4px rgba(44,36,32,0.07)",
    display: "flex", alignItems: "center", gap: "1rem",
  },
  cardBody: { flex: 1 },
  cardName: { fontWeight: 700, fontSize: "1rem", color: "var(--c-text)" },
  cardMeta: { fontSize: "0.8rem", color: "var(--c-text-muted)", marginTop: "0.15rem" },
  communityBadge: {
    padding: "2px 9px", borderRadius: "999px", fontSize: "0.72rem",
    fontWeight: 600, background: "var(--c-tag-bg)", color: "var(--c-tag-text)",
  },
  actions: { display: "flex", gap: "0.5rem" },
  btn: (variant) => ({
    padding: "0.35rem 0.85rem", borderRadius: "8px", fontSize: "0.8rem",
    fontWeight: 600, cursor: "pointer", border: "1.5px solid",
    ...(variant === "edit"
      ? { background: "transparent", borderColor: "var(--c-border)", color: "var(--c-text)" }
      : { background: "transparent", borderColor: "#f5c6c6", color: "#c0392b" }),
  }),
  divider: { borderTop: "1px solid var(--c-border)", margin: "1.5rem 0" },
  form: { display: "flex", flexDirection: "column", gap: "1rem", maxWidth: "480px" },
  field: { display: "flex", flexDirection: "column", gap: "0.3rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
  input: { padding: "0.6rem 0.9rem", border: "1.5px solid var(--c-border)", borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)" },
  textarea: { padding: "0.6rem 0.9rem", border: "1.5px solid var(--c-border)", borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)", resize: "vertical", minHeight: "70px" },
  submitBtn: {
    padding: "0.65rem 1.5rem", background: "var(--c-accent)", color: "#fff",
    border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.9rem",
    cursor: "pointer", alignSelf: "flex-start",
  },
  cancelBtn: {
    padding: "0.65rem 1.5rem", background: "transparent", color: "var(--c-text-muted)",
    border: "1.5px solid var(--c-border)", borderRadius: "999px", fontWeight: 600, fontSize: "0.9rem",
    cursor: "pointer", alignSelf: "flex-start",
  },
  error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.5rem 0.8rem", background: "#fdf0f0", borderRadius: "8px" },
  sectionLabel: { fontWeight: 700, fontSize: "0.95rem", color: "var(--c-text)", marginBottom: "0.75rem" },
};

function CookbookForm({ initial, onSave, onCancel, isCommunity }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onSave(name.trim(), description.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form style={S.form} onSubmit={handleSubmit}>
      {!isCommunity && (
        <div style={S.field}>
          <label style={S.label}>Name</label>
          <input style={S.input} type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekend Meals" />
        </div>
      )}
      <div style={S.field}>
        <label style={S.label}>Description <span style={{ fontWeight: 400, color: "var(--c-text-faint)" }}>optional</span></label>
        <textarea style={S.textarea} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What kind of recipes belong here?" />
      </div>
      {error && <p style={S.error}>{error}</p>}
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button style={S.submitBtn} type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</button>
        <button style={S.cancelBtn} type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Cookbooks() {
  const [cookbooks, setCookbooks] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      setCookbooks(await getCookbooks());
    } catch {
      setError("Failed to load cookbooks.");
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(name, description) {
    await createCookbook(name, description);
    setShowCreate(false);
    load();
  }

  async function handleUpdate(id, isCommunity, name, description) {
    await updateCookbook(id, isCommunity ? cookbooks.find((c) => c.id === id)?.name : name, description);
    setEditing(null);
    load();
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this cookbook? Its recipes will become uncategorized.")) return;
    try {
      await deleteCookbook(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1 style={S.heading}>Cookbooks</h1>
      <p style={S.sub}>Organize recipes into collections.</p>

      {error && <p style={S.error}>{error}</p>}

      <div style={S.grid}>
        {cookbooks.map((cb) => (
          <div key={cb.id}>
            {editing === cb.id ? (
              <div style={{ ...S.card, flexDirection: "column", alignItems: "flex-start" }}>
                <p style={{ ...S.cardName, marginBottom: "0.75rem" }}>Editing "{cb.name}"</p>
                <CookbookForm
                  initial={cb}
                  isCommunity={cb.is_community}
                  onSave={(name, desc) => handleUpdate(cb.id, cb.is_community, name, desc)}
                  onCancel={() => setEditing(null)}
                />
              </div>
            ) : (
              <div style={S.card}>
                <div style={S.cardBody}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span style={S.cardName}>{cb.name}</span>
                    {cb.is_community && <span style={S.communityBadge}>Community</span>}
                  </div>
                  <p style={S.cardMeta}>
                    {cb.recipe_count} recipe{cb.recipe_count !== 1 ? "s" : ""}
                    {cb.description ? ` · ${cb.description}` : ""}
                  </p>
                </div>
                <div style={S.actions}>
                  <button style={S.btn("edit")} onClick={() => setEditing(cb.id)}>Edit</button>
                  {!cb.is_community && (
                    <button style={S.btn("delete")} onClick={() => handleDelete(cb.id)}>Delete</button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <hr style={S.divider} />
      <p style={S.sectionLabel}>New Cookbook</p>
      {showCreate ? (
        <CookbookForm onSave={handleCreate} onCancel={() => setShowCreate(false)} />
      ) : (
        <button style={S.submitBtn} onClick={() => setShowCreate(true)}>+ Create Cookbook</button>
      )}
    </>
  );
}
