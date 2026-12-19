import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RecipeCard from "../components/RecipeCard";
import { getCookbooks, getRecipes } from "../api";

const SOURCE_LABELS = { instagram: "Instagram", youtube: "YouTube", manual: "Manual" };
const SOURCE_COLORS = {
  instagram: { active: "#9b2c6a", border: "#f0c8e0" },
  youtube:   { active: "#c0392b", border: "#f5c6c6" },
  manual:    { active: "#2e7d32", border: "#b8ddb9" },
};

const S = {
  header: { marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "1px solid #e8e0d6" },
  h1: { fontSize: "2.4rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  subtitle: { color: "#8a7f74", fontSize: "0.95rem" },
  searchWrap: { marginBottom: "1.25rem" },
  searchInput: {
    width: "100%", padding: "0.65rem 1rem 0.65rem 2.5rem",
    border: "1.5px solid #e8e0d6", borderRadius: "10px",
    fontSize: "0.95rem", background: "#fff", boxSizing: "border-box",
    outline: "none",
  },
  searchIcon: {
    position: "absolute", left: "0.9rem", top: "50%", transform: "translateY(-50%)",
    color: "#a89c95", pointerEvents: "none", fontSize: "0.9rem",
  },
  filters: { marginBottom: "1.75rem", display: "flex", flexDirection: "column", gap: "0.6rem" },
  filterRow: { display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" },
  filterLabel: {
    fontSize: "0.75rem", fontWeight: 700, color: "#a89c95",
    textTransform: "uppercase", letterSpacing: "0.07em", width: "52px", flexShrink: 0,
  },
  chip: (active, colors) => ({
    padding: "0.28rem 0.85rem",
    borderRadius: "999px",
    border: `1.5px solid ${active ? (colors?.active ?? "#c45c26") : (colors?.border ?? "#e8e0d6")}`,
    background: active ? (colors?.active ?? "#c45c26") : "#fff",
    color: active ? "#fff" : "#6b5e58",
    fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
  }),
  divider: { width: "1px", height: "16px", background: "#e8e0d6", margin: "0 0.1rem" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.5rem" },
  empty: { textAlign: "center", padding: "6rem 0", color: "#8a7f74" },
  emptyIcon: { fontSize: "3.5rem", marginBottom: "1rem" },
  emptyLink: { color: "#c45c26", fontWeight: 600, textDecoration: "none" },
  error: { color: "#c0392b" },
  loading: { color: "#8a7f74", padding: "4rem 0", textAlign: "center" },
};

export default function Home() {
  const [allRecipes, setAllRecipes] = useState([]);
  const [cookbooks, setCookbooks] = useState([]);
  const [activeTags, setActiveTags] = useState([]);
  const [activeSources, setActiveSources] = useState([]);
  const [activeCookbook, setActiveCookbook] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      getRecipes().catch(() => { setError("Could not load recipes. Is the backend running?"); return []; }),
      getCookbooks().catch(() => []),
    ]).then(([recipes, cbs]) => {
      setAllRecipes(recipes);
      setCookbooks(cbs);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={S.loading}>Loading your cookbook…</p>;
  if (error) return <p style={S.error}>{error}</p>;

  const allTags = [...new Set(
    allRecipes.flatMap((r) => r.tags ? r.tags.split(",").map((t) => t.trim()).filter(Boolean) : [])
  )].sort();

  const presentSources = [...new Set(allRecipes.map((r) => r.source_type))].sort();

  function toggleTag(tag) {
    setActiveTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);
  }
  function toggleSource(src) {
    setActiveSources((prev) => prev.includes(src) ? prev.filter((s) => s !== src) : [...prev, src]);
  }

  const q = search.trim().toLowerCase();
  const hasFilters = activeTags.length > 0 || activeSources.length > 0 || activeCookbook || q;

  const recipes = allRecipes.filter((r) => {
    if (activeSources.length > 0 && !activeSources.includes(r.source_type)) return false;
    if (activeTags.length > 0) {
      const recipeTags = r.tags ? r.tags.split(",").map((t) => t.trim()) : [];
      if (!activeTags.every((t) => recipeTags.includes(t))) return false;
    }
    if (activeCookbook !== null) {
      if (activeCookbook === 0) {
        if (r.cookbook) return false;
      } else {
        if (!r.cookbook || r.cookbook.id !== activeCookbook) return false;
      }
    }
    if (q && !r.title.toLowerCase().includes(q) && !(r.description || "").toLowerCase().includes(q)) return false;
    return true;
  });

  const showFilters = allTags.length > 0 || presentSources.length > 1 || cookbooks.length > 0;
  const activeCookbookName = cookbooks.find((c) => c.id === activeCookbook)?.name ?? "Uncategorized";

  return (
    <>
      <div style={S.header}>
        <h1 style={S.h1}>My Recipes</h1>
        <p style={S.subtitle}>
          {allRecipes.length === 0 ? "No recipes yet" : `${allRecipes.length} recipe${allRecipes.length === 1 ? "" : "s"}`}
        </p>
      </div>

      <div style={{ ...S.searchWrap, position: "relative" }}>
        <span style={S.searchIcon}>🔍</span>
        <input
          style={S.searchInput}
          type="text"
          placeholder="Search recipes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {showFilters && (
        <div style={S.filters}>
          {cookbooks.length > 0 && (
            <div style={S.filterRow}>
              <span style={S.filterLabel}>Book</span>
              <button style={S.chip(activeCookbook === null)} onClick={() => setActiveCookbook(null)}>All</button>
              <div style={S.divider} />
              {cookbooks.map((cb) => (
                <button key={cb.id} style={S.chip(activeCookbook === cb.id)} onClick={() => setActiveCookbook(cb.id)}>
                  {cb.name}
                </button>
              ))}
              <button style={S.chip(activeCookbook === 0)} onClick={() => setActiveCookbook(0)}>Uncategorized</button>
            </div>
          )}

          {presentSources.length > 1 && (
            <div style={S.filterRow}>
              <span style={S.filterLabel}>Source</span>
              <button style={S.chip(activeSources.length === 0)} onClick={() => setActiveSources([])}>All</button>
              <div style={S.divider} />
              {presentSources.map((src) => (
                <button key={src} style={S.chip(activeSources.includes(src), SOURCE_COLORS[src])} onClick={() => toggleSource(src)}>
                  {SOURCE_LABELS[src] ?? src}
                </button>
              ))}
            </div>
          )}

          {allTags.length > 0 && (
            <div style={S.filterRow}>
              <span style={S.filterLabel}>Tags</span>
              <button style={S.chip(activeTags.length === 0)} onClick={() => setActiveTags([])}>All</button>
              <div style={S.divider} />
              {allTags.map((t) => (
                <button key={t} style={S.chip(activeTags.includes(t))} onClick={() => toggleTag(t)}>
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {recipes.length === 0 ? (
        <div style={S.empty}>
          <div style={S.emptyIcon}>{hasFilters ? "🔍" : "🍳"}</div>
          <p>
            {hasFilters
              ? <>No recipes match{activeCookbook !== null ? ` in "${activeCookbookName}"` : ""}.</>
              : <>Your cookbook is empty.<br /><Link to="/add" style={S.emptyLink}>Add your first recipe →</Link></>
            }
          </p>
        </div>
      ) : (
        <div style={S.grid}>
          {recipes.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      )}
    </>
  );
}
