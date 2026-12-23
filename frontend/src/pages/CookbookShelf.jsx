import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCookbooks, createCookbook, updateCookbook, deleteCookbook, isLoggedIn } from "../api";

const PALETTE = ["#c45c26", "#2e7d32", "#1565c0", "#6a1b9a", "#ad1457", "#00695c", "#4e342e"];
const COMMUNITY_COLOR = "#b8860b";

function bookColor(cb) {
  if (cb.is_community) return COMMUNITY_COLOR;
  return PALETTE[cb.id % PALETTE.length];
}

function darken(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (n >> 16) - 30);
  const g = Math.max(0, ((n >> 8) & 0xff) - 30);
  const b = Math.max(0, (n & 0xff) - 30);
  return `rgb(${r},${g},${b})`;
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + 40);
  const g = Math.min(255, ((n >> 8) & 0xff) + 40);
  const b = Math.min(255, (n & 0xff) + 40);
  return `rgb(${r},${g},${b})`;
}

function Book({ cb, onEdit, onDelete, onClick, isAdmin }) {
  const [hovered, setHovered] = useState(false);
  const color = bookColor(cb);
  const spine = darken(color);
  const page1 = lighten(color);
  const page2 = lighten(page1.startsWith("rgb") ? color : page1);

  return (
    <div
      style={{ position: "relative", width: "150px", flexShrink: 0 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Page stack effect — behind the book */}
      <div style={{
        position: "absolute", left: "-6px", top: "3px",
        width: "150px", height: "220px",
        background: page2, borderRadius: "2px 8px 8px 2px",
        zIndex: 0,
      }} />
      <div style={{
        position: "absolute", left: "-3px", top: "1.5px",
        width: "150px", height: "220px",
        background: page1, borderRadius: "2px 8px 8px 2px",
        zIndex: 1,
      }} />

      {/* Book cover */}
      <div
        onClick={onClick}
        style={{
          position: "relative", zIndex: 2,
          width: "150px", height: "220px",
          background: color, borderRadius: "2px 8px 8px 2px",
          cursor: "pointer",
          boxShadow: hovered
            ? "4px 6px 20px rgba(0,0,0,0.4)"
            : "2px 4px 10px rgba(0,0,0,0.25)",
          transform: hovered ? "translateY(-8px)" : "translateY(0)",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          display: "flex", flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Spine strip */}
        <div style={{
          position: "absolute", left: 0, top: 0,
          width: "14px", height: "100%",
          background: spine, borderRadius: "2px 0 0 2px",
        }} />

        {/* Content */}
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          padding: "1rem 0.75rem 0.75rem 1.25rem",
          gap: "0.5rem",
        }}>
          {cb.is_community && (
            <span style={{ fontSize: "1.5rem" }}>📖</span>
          )}
          <span style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontWeight: 700, fontSize: "0.9rem", color: "#fff",
            textAlign: "center", lineHeight: 1.3,
            textShadow: "0 1px 3px rgba(0,0,0,0.4)",
            wordBreak: "break-word",
          }}>
            {cb.name}
          </span>
        </div>

        {/* Recipe count badge */}
        <div style={{
          padding: "0.4rem 0.75rem 0.6rem 1.25rem",
          fontSize: "0.72rem", color: "rgba(255,255,255,0.8)",
          fontWeight: 600,
        }}>
          {cb.recipe_count} recipe{cb.recipe_count !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Admin buttons — shown on hover when logged in */}
      {isAdmin && hovered && (
        <div style={{
          position: "absolute", top: "6px", right: "-2px",
          zIndex: 10, display: "flex", flexDirection: "column", gap: "3px",
        }}>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(cb); }}
            style={{
              width: "26px", height: "26px", borderRadius: "6px",
              background: "rgba(255,255,255,0.9)", border: "none",
              cursor: "pointer", fontSize: "0.75rem", display: "flex",
              alignItems: "center", justifyContent: "center",
              boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
            }}
            title="Edit"
          >✏️</button>
          {!cb.is_community && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(cb); }}
              style={{
                width: "26px", height: "26px", borderRadius: "6px",
                background: "rgba(255,255,255,0.9)", border: "none",
                cursor: "pointer", fontSize: "0.75rem", display: "flex",
                alignItems: "center", justifyContent: "center",
                boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
              }}
              title="Delete"
            >🗑</button>
          )}
        </div>
      )}
    </div>
  );
}

function NewBookCard({ onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: "150px", height: "220px", flexShrink: 0,
        border: "2px dashed var(--c-border)", borderRadius: "8px",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: "0.5rem",
        cursor: "pointer", color: "var(--c-text-muted)",
        background: hovered ? "var(--c-surface-alt)" : "transparent",
        transition: "background 0.15s",
      }}
    >
      <span style={{ fontSize: "2rem", lineHeight: 1 }}>+</span>
      <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>New Cookbook</span>
    </div>
  );
}

function CookbookForm({ initial, isCommunity, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const S = {
    form: { display: "flex", flexDirection: "column", gap: "1rem", maxWidth: "480px" },
    field: { display: "flex", flexDirection: "column", gap: "0.3rem" },
    label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
    input: { padding: "0.6rem 0.9rem", border: "1.5px solid var(--c-border)", borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)" },
    textarea: { padding: "0.6rem 0.9rem", border: "1.5px solid var(--c-border)", borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)", resize: "vertical", minHeight: "70px" },
    submitBtn: { padding: "0.65rem 1.5rem", background: "var(--c-accent)", color: "#fff", border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer" },
    cancelBtn: { padding: "0.65rem 1.5rem", background: "transparent", color: "var(--c-text-muted)", border: "1.5px solid var(--c-border)", borderRadius: "999px", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer" },
    error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.5rem 0.8rem", background: "#fdf0f0", borderRadius: "8px" },
  };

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

export default function CookbookShelf() {
  const navigate = useNavigate();
  const isAdmin = isLoggedIn();
  const [cookbooks, setCookbooks] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try { setCookbooks(await getCookbooks()); }
    catch { setError("Failed to load cookbooks."); }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(name, description) {
    await createCookbook(name, description);
    setShowCreate(false);
    load();
  }

  async function handleUpdate(cb, name, description) {
    await updateCookbook(cb.id, cb.is_community ? cb.name : name, description);
    setEditing(null);
    load();
  }

  async function handleDelete(cb) {
    if (!window.confirm(`Delete "${cb.name}"? Its recipes will become uncategorized.`)) return;
    try { await deleteCookbook(cb.id); load(); }
    catch (err) { setError(err.message); }
  }

  const errorStyle = { color: "#c0392b", fontSize: "0.875rem", padding: "0.5rem 0.8rem", background: "#fdf0f0", borderRadius: "8px", marginBottom: "1rem" };

  return (
    <>
      <h1 style={{ fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem", color: "var(--c-text)" }}>
        Cookbooks
      </h1>
      <p style={{ color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2.5rem" }}>
        {cookbooks.length} collection{cookbooks.length !== 1 ? "s" : ""}
      </p>

      {error && <p style={errorStyle}>{error}</p>}

      {/* Bookshelf */}
      <div style={{
        paddingBottom: "1.5rem",
        borderBottom: "4px solid var(--c-border)",
        marginBottom: "2rem",
      }}>
        <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          {cookbooks.map((cb) => (
            <Book
              key={cb.id}
              cb={cb}
              isAdmin={isAdmin}
              onClick={() => navigate(`/cookbook/${cb.id}`)}
              onEdit={(cb) => { setShowCreate(false); setEditing(cb); }}
              onDelete={handleDelete}
            />
          ))}
          {isAdmin && (
            <NewBookCard onClick={() => { setEditing(null); setShowCreate(true); }} />
          )}
        </div>
      </div>

      {/* Inline form */}
      {(editing || showCreate) && (
        <div style={{ marginTop: "1.5rem" }}>
          <p style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--c-text)", marginBottom: "0.75rem" }}>
            {editing ? `Editing "${editing.name}"` : "New Cookbook"}
          </p>
          {editing ? (
            <CookbookForm
              initial={editing}
              isCommunity={editing.is_community}
              onSave={(name, desc) => handleUpdate(editing, name, desc)}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <CookbookForm
              onSave={handleCreate}
              onCancel={() => setShowCreate(false)}
            />
          )}
        </div>
      )}
    </>
  );
}
