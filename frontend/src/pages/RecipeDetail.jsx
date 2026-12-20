import React, { useEffect, useRef, useState } from "react";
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
  back: { textDecoration: "none", color: "var(--c-text-muted)", fontSize: "0.875rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", marginBottom: "2rem" },
  layout: { display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: "3rem", alignItems: "start" },
  media: { width: "100%", borderRadius: "16px", objectFit: "cover", display: "block" },
  embedWrap: { position: "relative", paddingBottom: "56.25%", borderRadius: "16px", overflow: "hidden", background: "#000" },
  embed: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" },
  placeholder: {
    width: "100%", aspectRatio: "4/3",
    background: "linear-gradient(135deg, var(--c-tag-bg) 0%, var(--c-border) 100%)",
    borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "5rem",
  },
  badge: (type) => ({
    ...(BADGE_COLORS[type] || { background: "#f0ede8", color: "#6b6b6b" }),
    display: "inline-block", padding: "3px 10px", borderRadius: "999px",
    fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.75rem",
  }),
  title: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.2, marginBottom: "1.5rem", color: "var(--c-text)" },
  divider: { border: "none", borderTop: "1px solid var(--c-border)", margin: "1.25rem 0" },
  sectionLabel: { fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--c-text-muted)", marginBottom: "0.6rem" },
  description: { fontSize: "0.95rem", lineHeight: 1.75, color: "var(--c-text-secondary)", whiteSpace: "pre-wrap" },
  ingredientList: { listStyle: "none", padding: 0 },
  ingredientItem: { padding: "0.35rem 0", borderBottom: "1px solid var(--c-border-light)", fontSize: "0.95rem", color: "var(--c-text)", display: "flex", gap: "0.5rem", alignItems: "baseline" },
  stepList: { listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" },
  stepItem: { display: "flex", gap: "1rem", alignItems: "flex-start", fontSize: "0.95rem", color: "var(--c-text)", lineHeight: 1.65 },
  stepNum: { background: "var(--c-accent)", color: "#fff", borderRadius: "50%", width: "24px", height: "24px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, flexShrink: 0, marginTop: "1px" },
  actions: { display: "flex", gap: "0.75rem", marginTop: "2rem", alignItems: "center" },
  sourceLink: { fontSize: "0.875rem", color: "var(--c-accent)", textDecoration: "none", fontWeight: 500 },
  editBtn: { padding: "0.45rem 1rem", background: "transparent", border: "1px solid var(--c-border)", borderRadius: "8px", color: "var(--c-text)", fontWeight: 500, fontSize: "0.85rem", textDecoration: "none" },
  deleteBtn: { marginLeft: "auto", padding: "0.45rem 1rem", background: "transparent", border: "1px solid var(--c-border)", borderRadius: "8px", color: "var(--c-text-muted)", cursor: "pointer", fontSize: "0.85rem" },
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

const thumbBtn = (active) => ({
  padding: 0, border: `2px solid ${active ? "var(--c-accent)" : "transparent"}`,
  borderRadius: "8px", cursor: "pointer", background: "none",
  outline: "none", transition: "border-color 0.15s", flexShrink: 0,
});
const thumbStyle = { width: "72px", height: "56px", objectFit: "cover", borderRadius: "6px", display: "block" };

function Lightbox({ src, type, onClose }) {
  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 1000, cursor: "zoom-out",
    }}>
      {type === "video"
        ? <video src={src} controls autoPlay onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "92vw", maxHeight: "92vh", borderRadius: "8px" }} />
        : <img src={src} alt="" onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "92vw", maxHeight: "92vh", objectFit: "contain", borderRadius: "8px" }} />
      }
      <button onClick={onClose} style={{
        position: "fixed", top: "1.25rem", right: "1.25rem",
        background: "rgba(255,255,255,0.15)", border: "none", borderRadius: "50%",
        width: "36px", height: "36px", color: "#fff", fontSize: "1.1rem",
        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
      }}>✕</button>
    </div>
  );
}

function MediaStrip({ media, selected, onSelect, onLightbox }) {
  if (media.length === 0) return null;
  const handler = onLightbox
    ? (m) => onLightbox({ src: mediaUrl(m.filename), type: m.media_type })
    : onSelect;
  return (
    <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
      {media.map((m) => (
        <button key={m.id} style={thumbBtn(m.id === selected?.id)} onClick={() => handler(m)}>
          {m.media_type === "video"
            ? <video src={mediaUrl(m.filename)} style={{ ...thumbStyle, pointerEvents: "none" }} muted />
            : <img src={mediaUrl(m.filename)} alt="" style={thumbStyle} />
          }
        </button>
      ))}
    </div>
  );
}

function MediaPane({ recipe }) {
  const defaultMedia = recipe.media.find((m) => m.is_primary) || recipe.media[0] || null;
  const [selected, setSelected] = useState(defaultMedia);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    setSelected(recipe.media.find((m) => m.is_primary) || recipe.media[0] || null);
  }, [recipe.id]);

  const youtubeVid = recipe.source_type === "youtube" ? youtubeId(recipe.source_url) : null;
  const igCode = recipe.source_type === "instagram" ? instagramShortcode(recipe.source_url) : null;

  const closeLightbox = () => setLightbox(null);

  if (youtubeVid) {
    return (
      <div>
        <div style={S.embedWrap}>
          <iframe style={S.embed} src={`https://www.youtube.com/embed/${youtubeVid}`} title={recipe.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
        <MediaStrip media={recipe.media} selected={null} onLightbox={setLightbox} />
        {lightbox && <Lightbox {...lightbox} onClose={closeLightbox} />}
      </div>
    );
  }

  if (igCode) {
    return (
      <div>
        <div style={{ ...S.embedWrap, paddingBottom: "120%", background: "#fafafa" }}>
          <iframe style={S.embed} src={`https://www.instagram.com/p/${igCode}/embed/`}
            title={recipe.title} allowFullScreen scrolling="no" />
        </div>
        <MediaStrip media={recipe.media} selected={null} onLightbox={setLightbox} />
        {lightbox && <Lightbox {...lightbox} onClose={closeLightbox} />}
      </div>
    );
  }

  if (!selected) return <div style={S.placeholder}>🍽️</div>;

  return (
    <div>
      <div onClick={() => setLightbox({ src: mediaUrl(selected.filename), type: selected.media_type })}
        style={{ cursor: "zoom-in" }}>
        {selected.media_type === "video"
          ? <video key={selected.id} src={mediaUrl(selected.filename)} style={S.media} controls
              onClick={(e) => e.stopPropagation()} />
          : <img key={selected.id} src={mediaUrl(selected.filename)} alt={recipe.title} style={S.media} />
        }
      </div>
      {recipe.media.length > 1 && (
        <MediaStrip media={recipe.media} selected={selected} onSelect={setSelected} />
      )}
      {lightbox && <Lightbox {...lightbox} onClose={closeLightbox} />}
    </div>
  );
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
  if (!recipe) return <p style={{ color: "var(--c-text-muted)", padding: "4rem 0", textAlign: "center" }}>Loading…</p>;

  const toIngredients = (text) => text
    ? text.split("\n").filter(l => l.trim()).map((l, i) => (
        <li key={i} style={S.ingredientItem}>
          <span style={{ color: "var(--c-accent)", fontWeight: 700, fontSize: "1.1rem", lineHeight: 1 }}>·</span>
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
            <p style={{ fontSize: "0.9rem", color: "var(--c-text-muted)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              ⏱ {formatTime(recipe.time_minutes)}
            </p>
          )}

          {recipe.tags && (
            <div style={{ marginBottom: "1rem", display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {recipe.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                <span key={t} style={{ padding: "3px 10px", borderRadius: "999px", background: "var(--c-tag-bg)", color: "var(--c-tag-text)", fontSize: "0.78rem", fontWeight: 600 }}>
                  {t}
                </span>
              ))}
            </div>
          )}

          {recipe.inspired_from && (
            <div style={{ marginBottom: "1rem", display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--c-text-faint)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", marginRight: "0.2rem" }}>Inspired by</span>
              {recipe.inspired_from.split(",").map((v) => v.trim()).filter(Boolean).map((v) => (
                <span key={v} style={{ padding: "3px 10px", borderRadius: "999px", background: "var(--c-inspired-bg)", color: "var(--c-inspired-text)", fontSize: "0.78rem", fontWeight: 600 }}>
                  {v}
                </span>
              ))}
            </div>
          )}

          {recipe.cuisine && (
            <div style={{ marginBottom: "1rem", display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--c-text-faint)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", marginRight: "0.2rem" }}>Cuisine</span>
              {recipe.cuisine.split(",").map((v) => v.trim()).filter(Boolean).map((v) => (
                <span key={v} style={{ padding: "3px 10px", borderRadius: "999px", background: "var(--c-tag-bg)", color: "var(--c-tag-text)", fontSize: "0.78rem", fontWeight: 600 }}>
                  {v}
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
