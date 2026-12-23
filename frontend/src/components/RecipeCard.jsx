import React, { useState } from "react";
import { Link } from "react-router-dom";
import { mediaUrl, toggleFavorite, isLoggedIn } from "../api";
import { formatTime } from "../utils";

const BADGE_COLORS = {
  instagram: { background: "#fce8f3", color: "#9b2c6a" },
  youtube:   { background: "#fee8e8", color: "#c0392b" },
  manual:    { background: "#e8f5e9", color: "#2e7d32" },
};

const S = {
  card: {
    background: "var(--c-surface)",
    borderRadius: "16px",
    overflow: "hidden",
    boxShadow: "0 2px 8px rgba(44,36,32,0.07)",
    textDecoration: "none",
    color: "var(--c-text)",
    display: "flex",
    flexDirection: "column",
  },
  thumb: {
    width: "100%",
    aspectRatio: "4/3",
    objectFit: "cover",
    display: "block",
  },
  placeholder: {
    width: "100%",
    aspectRatio: "4/3",
    background: "linear-gradient(135deg, var(--c-tag-bg) 0%, var(--c-border) 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "3rem",
  },
  body: { padding: "1rem 1.1rem 1.1rem" },
  title: {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontWeight: 700,
    fontSize: "1.05rem",
    marginBottom: "0.6rem",
    lineHeight: 1.3,
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    color: "var(--c-text)",
  },
  meta: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  date: { fontSize: "0.75rem", color: "var(--c-text-faint)" },
};

function badge(source_type) {
  const colors = BADGE_COLORS[source_type] || { background: "#f0ede8", color: "#6b6b6b" };
  const label = { instagram: "Instagram", youtube: "YouTube", manual: "Manual" }[source_type] ?? "URL";
  return (
    <span style={{ ...colors, padding: "2px 9px", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600 }}>
      {label}
    </span>
  );
}

function youtubeId(url) {
  if (!url) return null;
  const m = url.match(/[?&]v=([A-Za-z0-9_-]+)/) || url.match(/youtu\.be\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}

const SOURCE_PLACEHOLDERS = {
  instagram: { icon: "📸", bg: "linear-gradient(135deg, #fce8f3 0%, #f5c6e0 100%)" },
  youtube:   { icon: "▶️", bg: "linear-gradient(135deg, #fee8e8 0%, #f5c6c6 100%)" },
};

function Thumbnail({ recipe }) {
  const { source_type, source_url, primary_media, title } = recipe;

  if (primary_media) {
    return primary_media.media_type === "video"
      ? <video src={mediaUrl(primary_media.filename)} style={S.thumb} muted playsInline />
      : <img src={mediaUrl(primary_media.filename)} alt={title} style={S.thumb} />;
  }

  if (source_type === "youtube") {
    const vid = youtubeId(source_url);
    if (vid) return <img src={`https://img.youtube.com/vi/${vid}/hqdefault.jpg`} alt={title} style={S.thumb} />;
  }

  const sp = SOURCE_PLACEHOLDERS[source_type];
  return (
    <div style={{ ...S.placeholder, background: sp?.bg ?? "linear-gradient(135deg, var(--c-tag-bg) 0%, var(--c-border) 100%)" }}>
      {sp?.icon ?? "🍽️"}
    </div>
  );
}

const tagStyle = {
  display: "inline-block", padding: "2px 8px", borderRadius: "999px",
  background: "var(--c-tag-bg)", color: "var(--c-tag-text)", fontSize: "0.7rem", fontWeight: 600,
  marginRight: "0.3rem",
};

export default function RecipeCard({ recipe, onFavoriteChange }) {
  const { id, title, source_type, created_at, tags, cookbooks, time_minutes, inspired_from, cuisine } = recipe;
  const [isFav, setIsFav] = useState(recipe.is_favorite ?? false);
  const loggedIn = isLoggedIn();
  const inspiredList = inspired_from ? inspired_from.split(",").map((v) => v.trim()).filter(Boolean) : [];
  const date = new Date(created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const tagList = tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : [];

  async function handleHeart(e) {
    e.preventDefault();
    e.stopPropagation();
    const prev = isFav;
    setIsFav(!prev);
    try {
      const data = await toggleFavorite(id);
      setIsFav(data.is_favorite);
      onFavoriteChange?.(id, data.is_favorite);
    } catch {
      setIsFav(prev);
    }
  }

  return (
    <Link to={`/recipe/${id}`} style={S.card} className="recipe-card">
      <div style={{ position: "relative" }}>
        <Thumbnail recipe={recipe} />
        {loggedIn && (
          <button
            onClick={handleHeart}
            aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
            style={{
              position: "absolute", top: "0.5rem", right: "0.5rem",
              background: "rgba(0,0,0,0.35)", border: "none", borderRadius: "999px",
              width: "2rem", height: "2rem", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "0.95rem", backdropFilter: "blur(4px)",
              transition: "transform 0.15s",
            }}
          >
            {isFav ? "❤️" : "🤍"}
          </button>
        )}
      </div>
      <div style={S.body}>
        <div style={S.title}>{title}</div>
        {tagList.length > 0 && (
          <div style={{ marginTop: "0.35rem", marginBottom: "0.1rem" }}>
            {tagList.map((t) => <span key={t} style={tagStyle}>{t}</span>)}
          </div>
        )}
        {cookbooks?.length > 0 && (
          <div style={{ marginTop: "0.4rem", marginBottom: "0.1rem", display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {cookbooks.map((cb) => (
              <Link
                key={cb.id}
                to={`/cookbook/${cb.id}`}
                onClick={(e) => e.stopPropagation()}
                style={{ fontSize: "0.7rem", color: "var(--c-text-muted)", fontWeight: 500, textDecoration: "none" }}
              >
                📖 {cb.name}
              </Link>
            ))}
          </div>
        )}
        {inspiredList.length > 0 && (
          <div style={{ marginTop: "0.4rem", marginBottom: "0.1rem" }}>
            <span style={{ fontSize: "0.7rem", color: "var(--c-text-muted)", fontWeight: 500 }}>
              💡 {inspiredList.join(", ")}
            </span>
          </div>
        )}
        {cuisine && (
          <div style={{ marginTop: "0.4rem", marginBottom: "0.1rem" }}>
            <span style={{ fontSize: "0.7rem", color: "var(--c-text-muted)", fontWeight: 500 }}>
              🍽️ {cuisine.split(",").map((v) => v.trim()).filter(Boolean).join(", ")}
            </span>
          </div>
        )}
        <div style={{ ...S.meta, marginTop: "0.5rem" }}>
          {badge(source_type)}
          <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            {formatTime(time_minutes) && (
              <span style={{ fontSize: "0.75rem", color: "var(--c-text-muted)" }}>⏱ {formatTime(time_minutes)}</span>
            )}
            <span style={S.date}>{date}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
