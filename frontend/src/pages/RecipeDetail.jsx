import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteRecipe, getRecipe, isLoggedIn, mediaUrl } from "../api";
import { formatTime } from "../utils";

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

const BADGE_COLORS = {
  instagram: { background: "#fce8f3", color: "#9b2c6a" },
  youtube:   { background: "#fee8e8", color: "#c0392b" },
  manual:    { background: "#e8f5e9", color: "#2e7d32" },
};

const S = {
  back: { textDecoration: "none", color: "#8a7f74", fontSize: "0.875rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", marginBottom: "2rem" },
  layout: { display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: "3rem", alignItems: "start" },
  media: { width: "100%", borderRadius: "16px", objectFit: "cover", display: "block" },
  embedWrap: { position: "relative", paddingBottom: "56.25%", borderRadius: "16px", overflow: "hidden", background: "#000" },
  embed: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" },
  placeholder: {
    width: "100%", aspectRatio: "4/3",
    background: "linear-gradient(135deg, #f5ebe3 0%, #ede0d4 100%)",
    borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "5rem",
  },
  badge: (type) => ({
    ...(BADGE_COLORS[type] || { background: "#f0ede8", color: "#6b6b6b" }),
    display: "inline-block", padding: "3px 10px", borderRadius: "999px",
    fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.75rem",
  }),
  title: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.2, marginBottom: "1.5rem" },
  divider: { border: "none", borderTop: "1px solid #e8e0d6", margin: "1.25rem 0" },
  sectionLabel: { fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8a7f74", marginBottom: "0.6rem" },
  description: { fontSize: "0.95rem", lineHeight: 1.75, color: "#4a3f3a", whiteSpace: "pre-wrap" },
  ingredientList: { listStyle: "none", padding: 0 },
  ingredientItem: { padding: "0.35rem 0", borderBottom: "1px solid #f0ebe6", fontSize: "0.95rem", color: "#2c2420", display: "flex", gap: "0.5rem", alignItems: "baseline" },
  stepList: { listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" },
  stepItem: { display: "flex", gap: "1rem", alignItems: "flex-start", fontSize: "0.95rem", color: "#2c2420", lineHeight: 1.65 },
  stepNum: { background: "#c45c26", color: "#fff", borderRadius: "50%", width: "24px", height: "24px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, flexShrink: 0, marginTop: "1px" },
  actions: { display: "flex", gap: "0.75rem", marginTop: "2rem", alignItems: "center" },
  sourceLink: { fontSize: "0.875rem", color: "#c45c26", textDecoration: "none", fontWeight: 500 },
  editBtn: { padding: "0.45rem 1rem", background: "transparent", border: "1px solid #e8e0d6", borderRadius: "8px", color: "#2c2420", fontWeight: 500, fontSize: "0.85rem", textDecoration: "none" },
  deleteBtn: { marginLeft: "auto", padding: "0.45rem 1rem", background: "transparent", border: "1px solid #e8e0d6", borderRadius: "8px", color: "#8a7f74", cursor: "pointer", fontSize: "0.85rem" },
  error: { color: "#c0392b" },
};

function youtubeId(url) {
  if (!url) return null;
  const m = url.match(/[?&]v=([A-Za-z0-9_-]+)/) || url.match(/youtu\.be\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}

function instagramShortcode(url) {
  if (!url) return null;
  const m = url.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}

function MediaPane({ recipe }) {
  const primary = recipe.media.find((m) => m.is_primary) || recipe.media[0];

  if (recipe.source_type === "youtube") {
    const vid = youtubeId(recipe.source_url);
    if (vid) return (
      <div style={S.embedWrap}>
        <iframe style={S.embed} src={`https://www.youtube.com/embed/${vid}`} title={recipe.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      </div>
    );
  }

  if (recipe.source_type === "instagram") {
    const sc = instagramShortcode(recipe.source_url);
    if (sc) return (
      <div style={{ ...S.embedWrap, paddingBottom: "120%", background: "#fafafa" }}>
        <iframe style={S.embed} src={`https://www.instagram.com/p/${sc}/embed/`}
          title={recipe.title} allowFullScreen scrolling="no" />
      </div>
    );
  }

  if (primary) {
    return primary.media_type === "video"
      ? <video src={mediaUrl(primary.filename)} style={S.media} controls />
      : <img src={mediaUrl(primary.filename)} alt={recipe.title} style={S.media} />;
  }

  return <div style={S.placeholder}>🍽️</div>;
}

export default function RecipeDetail() {
  const isMobile = useIsMobile();
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getRecipe(id).then(setRecipe).catch(() => setError("Recipe not found."));
  }, [id]);

  async function handleDelete() {
    if (!window.confirm("Delete this recipe?")) return;
    await deleteRecipe(id);
    navigate("/");
  }

  if (error) return <p style={S.error}>{error}</p>;
  if (!recipe) return <p style={{ color: "#8a7f74", padding: "4rem 0", textAlign: "center" }}>Loading…</p>;

  const toIngredients = (text) => text
    ? text.split("\n").filter(l => l.trim()).map((l, i) => (
        <li key={i} style={S.ingredientItem}>
          <span style={{ color: "#c45c26", fontWeight: 700, fontSize: "1.1rem", lineHeight: 1 }}>·</span>
          {l.trim()}
        </li>
      ))
    : null;

  const toSteps = (text) => text
    ? text.split("\n").filter(l => l.trim()).map((l, i) => (
        <li key={i} style={S.stepItem}>
          <span style={S.stepNum}>{i + 1}</span>
          <span>{l.trim()}</span>
        </li>
      ))
    : null;

  return (
    <>
      <Link to="/" style={S.back} className="back-link">← All recipes</Link>
      <div style={isMobile ? { display: "flex", flexDirection: "column", gap: "1.5rem" } : S.layout}>
        <div><MediaPane recipe={recipe} /></div>
        <div>
          <span style={S.badge(recipe.source_type)}>
            {{ instagram: "Instagram", youtube: "YouTube", manual: "Manual" }[recipe.source_type] ?? "URL"}
          </span>
          <h1 style={S.title}>{recipe.title}</h1>
          {formatTime(recipe.time_minutes) && (
            <p style={{ fontSize: "0.9rem", color: "#8a7f74", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              ⏱ {formatTime(recipe.time_minutes)}
            </p>
          )}

          {recipe.tags && (
            <div style={{ marginBottom: "1rem", display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {recipe.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                <span key={t} style={{ padding: "3px 10px", borderRadius: "999px", background: "#f5ebe3", color: "#c45c26", fontSize: "0.78rem", fontWeight: 600 }}>
                  {t}
                </span>
              ))}
            </div>
          )}

          {recipe.description && <>
            <p style={S.sectionLabel}>About</p>
            <p style={S.description}>{recipe.description}</p>
          </>}

          {recipe.ingredients && <>
            <hr style={S.divider} />
            <p style={S.sectionLabel}>Ingredients</p>
            <ul style={S.ingredientList}>{toIngredients(recipe.ingredients)}</ul>
          </>}

          {recipe.steps && <>
            <hr style={S.divider} />
            <p style={S.sectionLabel}>Steps</p>
            <ol style={S.stepList}>{toSteps(recipe.steps)}</ol>
          </>}

          <div style={S.actions}>
            {recipe.source_url && (
              <a href={recipe.source_url} target="_blank" rel="noopener noreferrer" style={S.sourceLink}>
                View original ↗
              </a>
            )}
            {isLoggedIn() && <>
              <Link to={`/recipe/${recipe.id}/edit`} style={S.editBtn} className="btn-ghost">Edit</Link>
              <button style={S.deleteBtn} className="delete-btn" onClick={handleDelete}>Delete</button>
            </>}
          </div>
        </div>
      </div>
    </>
  );
}
