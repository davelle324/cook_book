import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { importVideo } from "../api";

const S = {
  form: { display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: "580px" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "#2c2420" },
  optional: { fontWeight: 400, color: "#a89c95", fontSize: "0.8rem" },
  input: {
    padding: "0.65rem 1rem", border: "1.5px solid #e8e0d6",
    borderRadius: "10px", fontSize: "0.95rem", background: "#fff",
  },
  hint: { fontSize: "0.78rem", color: "#a89c95" },
  btn: {
    padding: "0.75rem 1.75rem", background: "#c45c26", color: "#fff",
    border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.95rem",
    cursor: "pointer", alignSelf: "flex-start",
  },
  error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.6rem 0.9rem", background: "#fdf0f0", borderRadius: "8px" },
  sources: { display: "flex", gap: "0.6rem", flexWrap: "wrap" },
  chip: (color) => ({ background: color, padding: "3px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }),
};

export default function VideoImport() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const recipe = await importVideo(url.trim(), title.trim());
      navigate(`/recipe/${recipe.id}`);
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
        <input style={S.input} type="url" required value={url} onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.instagram.com/reel/... or https://www.youtube.com/watch?v=..." />
        <div style={S.sources}>
          <span style={S.chip("#fce8f3")}>📸 Instagram</span>
          <span style={S.chip("#fee8e8")}>▶️ YouTube</span>
        </div>
      </div>
      <div style={S.field}>
        <label style={S.label}>Title <span style={S.optional}>optional — auto-parsed from post</span></label>
        <input style={S.input} type="text" value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Lemon pasta" />
      </div>
      {error && <p style={S.error}>{error}</p>}
      <button style={S.btn} className="btn-primary" type="submit" disabled={loading}>
        {loading ? "Importing…" : "Import Recipe"}
      </button>
    </form>
  );
}
