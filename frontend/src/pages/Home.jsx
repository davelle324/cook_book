import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import RecipeCard from "../components/RecipeCard";
import { getCookbooks, getInspiredFrom, getRecipes } from "../api";

const SOURCE_LABELS = { instagram: "Instagram", youtube: "YouTube", manual: "Manual" };
const SOURCE_COLORS = {
  instagram: { active: "#9b2c6a", border: "#f0c8e0" },
  youtube:   { active: "#c0392b", border: "#f5c6c6" },
  manual:    { active: "#2e7d32", border: "#b8ddb9" },
};

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

const chip = (active, colors) => ({
  padding: "0.25rem 0.8rem",
  borderRadius: "999px",
  border: `1.5px solid ${active ? (colors?.active ?? "#c45c26") : (colors?.border ?? "#e8e0d6")}`,
  background: active ? (colors?.active ?? "#c45c26") : "#fff",
  color: active ? "#fff" : "#6b5e58",
  fontSize: "0.78rem", fontWeight: 600, cursor: "pointer",
  transition: "all 0.15s", whiteSpace: "nowrap",
});

function FilterSection({ label, children }) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#a89c95", marginBottom: "0.5rem", margin: "0 0 0.5rem" }}>
        {label}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
        {children}
      </div>
    </div>
  );
}

export default function Home() {
  const isMobile = useIsMobile();
  const [allRecipes, setAllRecipes] = useState([]);
  const [cookbooks, setCookbooks] = useState([]);
  const [activeTags, setActiveTags] = useState([]);
  const [activeSources, setActiveSources] = useState([]);
  const [activeCookbook, setActiveCookbook] = useState(null);
  const [activeInspiredFrom, setActiveInspiredFrom] = useState([]);
  const [allInspiredFrom, setAllInspiredFrom] = useState([]);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const searchRef = useRef(null);

  useEffect(() => {
    Promise.all([
      getRecipes().catch(() => { setError("Could not load recipes. Is the backend running?"); return []; }),
      getCookbooks().catch(() => []),
      getInspiredFrom().catch(() => []),
    ]).then(([recipes, cbs, inspired]) => {
      setAllRecipes(recipes);
      setCookbooks(cbs);
      setAllInspiredFrom(inspired);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: "#8a7f74", padding: "4rem 0", textAlign: "center" }}>Loading your cookbook…</p>;
  if (error) return <p style={{ color: "#c0392b" }}>{error}</p>;

  const allTags = [...new Set(
    allRecipes.flatMap((r) => r.tags ? r.tags.split(",").map((t) => t.trim()).filter(Boolean) : [])
  )].sort();
  const presentSources = [...new Set(allRecipes.map((r) => r.source_type))].sort();

  function toggleTag(t) { setActiveTags((p) => p.includes(t) ? p.filter((x) => x !== t) : [...p, t]); }
  function toggleSource(s) { setActiveSources((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s]); }
  function toggleInspiredFrom(v) { setActiveInspiredFrom((p) => p.includes(v) ? p.filter((x) => x !== v) : [...p, v]); }

  const q = search.trim().toLowerCase();
  const hasFilters = activeTags.length > 0 || activeSources.length > 0 || activeCookbook !== null || activeInspiredFrom.length > 0 || q;
  const activeFilterCount = activeTags.length + activeSources.length + (activeCookbook !== null ? 1 : 0) + activeInspiredFrom.length + (q ? 1 : 0);

  const recipes = allRecipes.filter((r) => {
    if (activeSources.length > 0 && !activeSources.includes(r.source_type)) return false;
    if (activeTags.length > 0) {
      const rt = r.tags ? r.tags.split(",").map((t) => t.trim()) : [];
      if (!activeTags.every((t) => rt.includes(t))) return false;
    }
    if (activeCookbook !== null) {
      if (activeCookbook === 0) { if (r.cookbook) return false; }
      else { if (!r.cookbook || r.cookbook.id !== activeCookbook) return false; }
    }
    if (activeInspiredFrom.length > 0) {
      const ri = r.inspired_from ? r.inspired_from.split(",").map((v) => v.trim()) : [];
      if (!activeInspiredFrom.every((v) => ri.includes(v))) return false;
    }
    if (q && !r.title.toLowerCase().includes(q) && !(r.description || "").toLowerCase().includes(q)) return false;
    return true;
  });

  const showFilters = allTags.length > 0 || presentSources.length > 1 || cookbooks.length > 0 || allInspiredFrom.length > 0;

  const sidebar = showFilters && (
    <div>
      {/* Search */}
      <div style={{ position: "relative", marginBottom: "1.5rem" }}>
        <span style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "#a89c95", fontSize: "0.85rem", pointerEvents: "none" }}>🔍</span>
        <input
          ref={searchRef}
          type="text"
          placeholder="Search recipes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%", boxSizing: "border-box",
            padding: "0.6rem 0.9rem 0.6rem 2.2rem",
            border: "1.5px solid #e8e0d6", borderRadius: "10px",
            fontSize: "0.9rem", background: "#fff", outline: "none",
          }}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#a89c95", fontSize: "1rem", lineHeight: 1 }}>✕</button>
        )}
      </div>

      {cookbooks.length > 0 && (
        <FilterSection label="Cookbook">
          <button style={chip(activeCookbook === null)} onClick={() => setActiveCookbook(null)}>All</button>
          {cookbooks.map((cb) => (
            <button key={cb.id} style={chip(activeCookbook === cb.id)} onClick={() => setActiveCookbook(cb.id)}>{cb.name}</button>
          ))}
          <button style={chip(activeCookbook === 0)} onClick={() => setActiveCookbook(0)}>Uncategorized</button>
        </FilterSection>
      )}

      {presentSources.length > 1 && (
        <FilterSection label="Source">
          <button style={chip(activeSources.length === 0)} onClick={() => setActiveSources([])}>All</button>
          {presentSources.map((src) => (
            <button key={src} style={chip(activeSources.includes(src), SOURCE_COLORS[src])} onClick={() => toggleSource(src)}>
              {SOURCE_LABELS[src] ?? src}
            </button>
          ))}
        </FilterSection>
      )}

      {allTags.length > 0 && (
        <FilterSection label="Tags">
          <button style={chip(activeTags.length === 0)} onClick={() => setActiveTags([])}>All</button>
          {allTags.map((t) => (
            <button key={t} style={chip(activeTags.includes(t))} onClick={() => toggleTag(t)}>{t}</button>
          ))}
        </FilterSection>
      )}

      {allInspiredFrom.length > 0 && (
        <FilterSection label="Inspired By">
          <button style={chip(activeInspiredFrom.length === 0)} onClick={() => setActiveInspiredFrom([])}>All</button>
          {allInspiredFrom.map((v) => (
            <button key={v} style={chip(activeInspiredFrom.includes(v))} onClick={() => toggleInspiredFrom(v)}>{v}</button>
          ))}
        </FilterSection>
      )}

      {hasFilters && (
        <button
          onClick={() => { setActiveTags([]); setActiveSources([]); setActiveCookbook(null); setActiveInspiredFrom([]); setSearch(""); }}
          style={{ fontSize: "0.78rem", color: "#c45c26", background: "none", border: "none", cursor: "pointer", padding: 0, fontWeight: 600, marginTop: "0.25rem" }}
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <div style={{ marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "1px solid #e8e0d6", display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
        <div>
          <h1 style={{ fontSize: "2.4rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" }}>My Recipes</h1>
          <p style={{ color: "#8a7f74", fontSize: "0.95rem" }}>
            {recipes.length !== allRecipes.length
              ? `${recipes.length} of ${allRecipes.length} recipe${allRecipes.length === 1 ? "" : "s"}`
              : `${allRecipes.length} recipe${allRecipes.length === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>

      {/* Mobile filter toggle */}
      {isMobile && showFilters && (
        <div style={{ marginBottom: "1rem" }}>
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            style={{
              padding: "0.5rem 1rem", borderRadius: "999px",
              border: `1.5px solid ${hasFilters ? "#c45c26" : "#e8e0d6"}`,
              background: hasFilters ? "#fff5f0" : "#fff",
              color: hasFilters ? "#c45c26" : "#6b5e58",
              fontSize: "0.85rem", fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", gap: "0.4rem",
            }}
          >
            Filters {activeFilterCount > 0 && <span style={{ background: "#c45c26", color: "#fff", borderRadius: "999px", fontSize: "0.68rem", padding: "1px 5px" }}>{activeFilterCount}</span>}
            <span style={{ fontSize: "0.7rem" }}>{filtersOpen ? "▲" : "▼"}</span>
          </button>
          {filtersOpen && (
            <div style={{ marginTop: "1rem", padding: "1rem", background: "#faf8f4", borderRadius: "12px" }}>
              {sidebar}
            </div>
          )}
        </div>
      )}

      {/* Desktop two-column layout */}
      <div style={isMobile ? {} : { display: "flex", gap: "2.5rem", alignItems: "flex-start" }}>
        {!isMobile && showFilters && (
          <aside style={{
            width: "220px", flexShrink: 0,
            position: "sticky", top: "76px",
            background: "#faf8f4", borderRadius: "14px",
            padding: "1.25rem",
            maxHeight: "calc(100vh - 96px)", overflowY: "auto",
          }}>
            {sidebar}
          </aside>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          {recipes.length === 0 ? (
            <div style={{ textAlign: "center", padding: "6rem 0", color: "#8a7f74" }}>
              <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>{hasFilters ? "🔍" : "🍳"}</div>
              <p>
                {hasFilters
                  ? "No recipes match the selected filters."
                  : <><br /><Link to="/add" style={{ color: "#c45c26", fontWeight: 600, textDecoration: "none" }}>Add your first recipe →</Link></>
                }
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.25rem" }}>
              {recipes.map((r) => <RecipeCard key={r.id} recipe={r} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
