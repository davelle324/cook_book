import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { importVideo } from "../api";
import { useDark } from "../context/DarkModeContext";

const S = {
  form: { display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: "580px" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
  optional: { fontWeight: 400, color: "var(--c-text-faint)", fontSize: "0.8rem" },
  hint: { fontSize: "0.78rem", color: "var(--c-text-faint)" },
  btn: {
    padding: "0.75rem 1.75rem", background: "var(--c-accent)", color: "#fff",
    border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.95rem",
    cursor: "pointer", alignSelf: "flex-start",
  },
  error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.6rem 0.9rem", background: "#fdf0f0", borderRadius: "8px" },
  sources: { display: "flex", gap: "0.6rem", flexWrap: "wrap" },
};

export default function VideoImport() {
  const { isDark } = useDark();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const inputStyle = {
    padding: "0.65rem 1rem", borderRadius: "10px", fontSize: "0.95rem",
    border: `1.5px solid ${isDark ? "#3a3530" : "#e8e0d6"}`,
    background: isDark ? "#2a2520" : "#fff",
    color: isDark ? "#f0ebe3" : "#2c2420",
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const recipe = await importVideo(url.trim(), title.trim());
      navigate(`/recipe/${recipe.id}/edit`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form style={S.form} onSubmit={handleSubmit}>
      <div style={S.field}>
        <label style={S.label}>URL</label>
        <input style={inputStyle} type="url" required value={url} onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.instagram.com/reel/... or https://www.youtube.com/watch?v=..." />
        <div style={S.sources}>
          <span style={{ padding: "3px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600, background: isDark ? "#3d1530" : "#fce8f3", color: isDark ? "#e888c8" : "#9b2c6a" }}>📸 Instagram</span>
          <span style={{ padding: "3px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600, background: isDark ? "#3d1818" : "#fee8e8", color: isDark ? "#e88888" : "#c0392b" }}>▶️ YouTube</span>
        </div>
      </div>
      <div style={S.field}>
        <label style={S.label}>Title <span style={S.optional}>optional — auto-fetched</span></label>
        <input style={inputStyle} type="text" value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Lemon pasta" />
      </div>
      {error && <p style={S.error}>{error}</p>}
      <button style={S.btn} className="btn-primary" type="submit" disabled={loading}>
        {loading ? "Importing…" : "Import Recipe"}
      </button>
    </form>
  );
}
