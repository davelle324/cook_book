import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPendingRecipes, approveRecipe, deleteRecipe, mediaUrl } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  empty: { textAlign: "center", padding: "5rem 0", color: "var(--c-text-muted)" },
  emptyIcon: { fontSize: "3rem", marginBottom: "1rem" },
  grid: { display: "flex", flexDirection: "column", gap: "1rem" },
  card: {
    display: "flex",
    gap: "1.25rem",
    padding: "1.25rem",
    background: "var(--c-surface)",
    border: "1px solid var(--c-border)",
    borderRadius: "14px",
    alignItems: "flex-start",
  },
  thumb: {
    width: "90px",
    height: "90px",
    objectFit: "cover",
    borderRadius: "10px",
    flexShrink: 0,
    background: "var(--c-surface-alt)",
  },
  thumbPlaceholder: {
    width: "90px",
    height: "90px",
    borderRadius: "10px",
    background: "var(--c-surface-alt)",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1.75rem",
  },
  info: { flex: 1, minWidth: 0 },
  title: { fontWeight: 700, fontSize: "1rem", marginBottom: "0.2rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--c-text)" },
  meta: { fontSize: "0.8rem", color: "var(--c-text-faint)", marginBottom: "0.5rem" },
  desc: { fontSize: "0.85rem", color: "var(--c-text-muted)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" },
  actions: { display: "flex", gap: "0.6rem", marginTop: "0.75rem" },
  approveBtn: {
    padding: "0.4rem 1rem",
    background: "#2e7d32",
    color: "#fff",
    border: "none",
    borderRadius: "999px",
    fontWeight: 600,
    fontSize: "0.8rem",
    cursor: "pointer",
  },
  rejectBtn: {
    padding: "0.4rem 1rem",
    background: "var(--c-surface)",
    color: "#c0392b",
    border: "1.5px solid #f5c6c6",
    borderRadius: "999px",
    fontWeight: 600,
    fontSize: "0.8rem",
    cursor: "pointer",
  },
  error: { color: "#c0392b", marginBottom: "1rem" },
};

export default function Pending() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    getPendingRecipes()
      .then(setRecipes)
      .catch((err) => {
        if (err.message === "Session expired") return;
        setError("Could not load pending recipes.");
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleApprove(id) {
    try {
      await approveRecipe(id);
      setRecipes((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError("Failed to approve recipe.");
    }
  }

  async function handleReject(id) {
    if (!window.confirm("Reject and delete this suggestion?")) return;
    try {
      await deleteRecipe(id);
      setRecipes((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError("Failed to reject recipe.");
    }
  }

  if (loading) return <p style={{ color: "var(--c-text-muted)", padding: "4rem 0", textAlign: "center" }}>Loading…</p>;

  return (
    <>
      <div style={{ marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "1px solid var(--c-border)" }}>
        <h1 style={S.heading}>Pending Suggestions</h1>
        <p style={S.sub}>{recipes.length === 0 ? "No pending suggestions" : `${recipes.length} suggestion${recipes.length === 1 ? "" : "s"} waiting for review`}</p>
      </div>

      {error && <p style={S.error}>{error}</p>}

      {recipes.length === 0 ? (
        <div style={S.empty}>
          <div style={S.emptyIcon}>✓</div>
          <p>All caught up — no pending suggestions.</p>
          <button style={{ marginTop: "1rem", background: "none", border: "none", color: "var(--c-accent)", fontWeight: 600, cursor: "pointer" }} onClick={() => navigate("/")}>
            Back to cookbook →
          </button>
        </div>
      ) : (
        <div style={S.grid}>
          {recipes.map((r) => {
            const primary = r.media?.find((m) => m.is_primary) || r.media?.[0];
            return (
              <div key={r.id} style={S.card}>
                {primary ? (
                  <img src={mediaUrl(primary.filename)} alt={r.title} style={S.thumb} />
                ) : (
                  <div style={S.thumbPlaceholder}>🍳</div>
                )}
                <div style={S.info}>
                  <div style={S.title}>{r.title}</div>
                  <div style={S.meta}>
                    {r.suggested_by ? `Suggested by ${r.suggested_by} · ` : ""}
                    {r.source_type} · {new Date(r.created_at).toLocaleDateString()}
                    {r.source_url && <> · <a href={r.source_url} target="_blank" rel="noreferrer" style={{ color: "var(--c-accent)" }}>view source</a></>}
                  </div>
                  {r.description && <div style={S.desc}>{r.description}</div>}
                  <div style={S.actions}>
                    <button style={S.approveBtn} onClick={() => handleApprove(r.id)}>Approve</button>
                    <button style={S.rejectBtn} onClick={() => handleReject(r.id)}>Reject</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
