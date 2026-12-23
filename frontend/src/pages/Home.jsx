import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import RecipeCard from "../components/RecipeCard";
import { getCookbooks, getCuisines, getInspiredFrom, getRecipes, isLoggedIn } from "../api";
import { formatTime } from "../utils";

const SOURCE_LABELS = { instagram: "Instagram", youtube: "YouTube", manual: "Manual" };
const SOURCE_COLORS = {
  instagram: { active: "#9b2c6a", border: "#f0c8e0" },
  youtube:   { active: "#c0392b", border: "#f5c6c6" },
  manual:    { active: "#2e7d32", border: "#b8ddb9" },
};
const BADGE_COLORS = {
  instagram: { background: "#fce8f3", color: "#9b2c6a" },
  youtube:   { background: "#fee8e8", color: "#c0392b" },
  manual:    { background: "#e8f5e9", color: "#2e7d32" },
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

function chip(active, colors) {
  return {
    padding: "0.25rem 0.8rem",
    borderRadius: "999px",
    border: `1.5px solid ${active ? (colors?.active ?? "var(--c-accent)") : "var(--c-border)"}`,
    background: active ? (colors?.active ?? "var(--c-accent)") : "var(--c-surface)",
    color: active ? "#fff" : "var(--c-text-muted)",
    fontSize: "0.78rem", fontWeight: 600, cursor: "pointer",
    transition: "all 0.15s", whiteSpace: "nowrap",
  };
}

function FilterSection({ label, children }) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--c-text-faint)", marginBottom: "0.5rem", margin: "0 0 0.5rem" }}>
        {label}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
        {children}
      </div>
    </div>
  );
}

function RecipeRow({ recipe }) {
  const { id, title, source_type, time_minutes, cookbooks, inspired_from } = recipe;
  const inspiredList = inspired_from ? inspired_from.split(",").map((v) => v.trim()).filter(Boolean) : [];
  const timeStr = formatTime(time_minutes);
  const badgeColors = BADGE_COLORS[source_type] || { background: "#f0ede8", color: "#6b6b6b" };
  const badgeLabel = SOURCE_LABELS[source_type] ?? "URL";

  return (
    <Link
      to={`/recipe/${id}`}
      className="recipe-row"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0.85rem 1rem",
        borderBottom: "1px solid var(--c-border)",
        textDecoration: "none",
        color: "var(--c-text)",
        background: "var(--c-surface)",
        gap: "1rem",
        transition: "background 0.15s",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: "0.95rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {title}
        </div>
        {(cookbooks?.length > 0 || inspiredList.length > 0) && (
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.2rem", fontSize: "0.75rem", color: "var(--c-text-muted)" }}>
            {cookbooks?.length > 0 && <span>📖 {cookbooks.map((c) => c.name).join(", ")}</span>}
            {inspiredList.length > 0 && <span>💡 {inspiredList.join(", ")}</span>}
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
        <span style={{ ...badgeColors, padding: "2px 9px", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 600 }}>
          {badgeLabel}
        </span>
        {timeStr && <span style={{ fontSize: "0.75rem", color: "var(--c-text-muted)" }}>⏱ {timeStr}</span>}
        <span style={{ color: "var(--c-text-faint)", fontSize: "0.8rem" }}>→</span>
      </div>
    </Link>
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
  const [activeCuisines, setActiveCuisines] = useState([]);
  const [allCuisines, setAllCuisines] = useState([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [listView, setListView] = useState(() => localStorage.getItem("listView") === "true");
  const [sort, setSort] = useState(() => localStorage.getItem("recipeSort") || "az");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const searchRef = useRef(null);

  function handleFavoriteChange(id, is_favorite) {
    setAllRecipes((prev) => prev.map((r) => r.id === id ? { ...r, is_favorite } : r));
  }

  useEffect(() => {
    Promise.all([
      getRecipes().catch(() => { setError("Could not load recipes. Is the backend running?"); return []; }),
      getCookbooks().catch(() => []),
      getInspiredFrom().catch(() => []),
      getCuisines().catch(() => []),
    ]).then(([recipes, cbs, inspired, cuisines]) => {
      setAllRecipes(recipes);
      setCookbooks(cbs);
      setAllInspiredFrom(inspired);
      setAllCuisines(cuisines);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => { setPage(1); }, [activeTags, activeSources, activeCookbook, activeInspiredFrom, activeCuisines, search, sort, favoritesOnly]);

  function toggleListView(val) {
    setListView(val);
    localStorage.setItem("listView", String(val));
  }

  function handleSortChange(val) {
    setSort(val);
    localStorage.setItem("recipeSort", val);
  }

  if (loading) return <p style={{ color: "var(--c-text-muted)", padding: "4rem 0", textAlign: "center" }}>Loading your cookbook…</p>;
  if (error) return <p style={{ color: "#c0392b" }}>{error}</p>;

  const allTags = [...new Set(
    allRecipes.flatMap((r) => r.tags ? r.tags.split(",").map((t) => t.trim()).filter(Boolean) : [])
  )].sort();
  const presentSources = [...new Set(allRecipes.map((r) => r.source_type))].sort();

  function toggleTag(t) { setActiveTags((p) => p.includes(t) ? p.filter((x) => x !== t) : [...p, t]); }
  function toggleSource(s) { setActiveSources((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s]); }
  function toggleInspiredFrom(v) { setActiveInspiredFrom((p) => p.includes(v) ? p.filter((x) => x !== v) : [...p, v]); }
  function toggleCuisine(v) { setActiveCuisines((p) => p.includes(v) ? p.filter((x) => x !== v) : [...p, v]); }

  const q = search.trim().toLowerCase();
  const hasFilters = activeTags.length > 0 || activeSources.length > 0 || activeCookbook !== null || activeInspiredFrom.length > 0 || activeCuisines.length > 0 || q || favoritesOnly;
  const activeFilterCount = activeTags.length + activeSources.length + (activeCookbook !== null ? 1 : 0) + activeInspiredFrom.length + activeCuisines.length + (q ? 1 : 0) + (favoritesOnly ? 1 : 0);

  const recipes = allRecipes.filter((r) => {
    if (activeSources.length > 0 && !activeSources.includes(r.source_type)) return false;
    if (activeTags.length > 0) {
      const rt = r.tags ? r.tags.split(",").map((t) => t.trim()) : [];
      if (!activeTags.every((t) => rt.includes(t))) return false;
    }
    if (activeCookbook !== null) {
      if (activeCookbook === 0) { if (r.cookbooks?.length) return false; }
      else { if (!r.cookbooks?.some((c) => c.id === activeCookbook)) return false; }
    }
    if (activeInspiredFrom.length > 0) {
      const ri = r.inspired_from ? r.inspired_from.split(",").map((v) => v.trim()) : [];
      if (!activeInspiredFrom.every((v) => ri.includes(v))) return false;
    }
    if (activeCuisines.length > 0) {
      const rc = r.cuisine ? r.cuisine.split(",").map((v) => v.trim()) : [];
      if (!activeCuisines.every((v) => rc.includes(v))) return false;
    }
    if (q && !r.title.toLowerCase().includes(q) && !(r.description || "").toLowerCase().includes(q) && !(r.ingredients || "").toLowerCase().includes(q)) return false;
    if (favoritesOnly && !r.is_favorite) return false;
    return true;
  });

  const sorted = [...recipes].sort((a, b) => {
    if (sort === "az") return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    if (sort === "za") return b.title.localeCompare(a.title, undefined, { sensitivity: "base" });
    if (sort === "newest") return new Date(b.created_at) - new Date(a.created_at);
    if (sort === "oldest") return new Date(a.created_at) - new Date(b.created_at);
    if (sort === "quickest") {
      if (!a.time_minutes && !b.time_minutes) return 0;
      if (!a.time_minutes) return 1;
      if (!b.time_minutes) return -1;
      return a.time_minutes - b.time_minutes;
    }
    return 0;
  });
  const PAGE_SIZE = 24;
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const pagedRecipes = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const showFilters = allTags.length > 0 || presentSources.length > 1 || cookbooks.length > 0 || allInspiredFrom.length > 0 || allCuisines.length > 0;

  const sidebar = showFilters && (
    <div>
      <div style={{ position: "relative", marginBottom: "1.5rem" }}>
        <span style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--c-text-faint)", fontSize: "0.85rem", pointerEvents: "none" }}>🔍</span>
        <input
          ref={searchRef}
          type="text"
          placeholder="Search recipes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%", boxSizing: "border-box",
            padding: "0.6rem 0.9rem 0.6rem 2.2rem",
            border: "1.5px solid var(--c-border)", borderRadius: "10px",
            fontSize: "0.9rem", background: "var(--c-input-bg)",
            color: "var(--c-text)", outline: "none",
          }}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--c-text-faint)", fontSize: "1rem", lineHeight: 1 }}>✕</button>
        )}
      </div>

      {isLoggedIn() && (
        <FilterSection label="Quick">
          <button style={chip(favoritesOnly)} onClick={() => setFavoritesOnly((v) => !v)}>❤️ Favorites</button>
        </FilterSection>
      )}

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

      {allCuisines.length > 0 && (
        <FilterSection label="Cuisine">
          <button style={chip(activeCuisines.length === 0)} onClick={() => setActiveCuisines([])}>All</button>
          {allCuisines.map((v) => (
            <button key={v} style={chip(activeCuisines.includes(v))} onClick={() => toggleCuisine(v)}>{v}</button>
          ))}
        </FilterSection>
      )}

      {hasFilters && (
        <button
          onClick={() => { setActiveTags([]); setActiveSources([]); setActiveCookbook(null); setActiveInspiredFrom([]); setActiveCuisines([]); setSearch(""); setFavoritesOnly(false); }}
          style={{ fontSize: "0.78rem", color: "var(--c-accent)", background: "none", border: "none", cursor: "pointer", padding: 0, fontWeight: 600, marginTop: "0.25rem" }}
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  const viewToggle = (
    <div style={{ display: "flex", border: "1px solid var(--c-border)", borderRadius: "8px", overflow: "hidden" }}>
      <button
        onClick={() => toggleListView(false)}
        title="Grid view"
        style={{
          padding: "0.35rem 0.7rem", border: "none", cursor: "pointer",
          background: !listView ? "var(--c-tag-bg)" : "transparent",
          color: !listView ? "var(--c-text)" : "var(--c-text-muted)",
          fontSize: "0.8rem", fontWeight: 600, transition: "all 0.15s",
        }}
      >
        ▦
      </button>
      <button
        onClick={() => toggleListView(true)}
        title="List view"
        style={{
          padding: "0.35rem 0.7rem", border: "none", cursor: "pointer",
          borderLeft: "1px solid var(--c-border)",
          background: listView ? "var(--c-tag-bg)" : "transparent",
          color: listView ? "var(--c-text)" : "var(--c-text-muted)",
          fontSize: "0.8rem", fontWeight: 600, transition: "all 0.15s",
        }}
      >
        ≡
      </button>
    </div>
  );

  return (
    <>
      <div style={{ marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "1px solid var(--c-border)", display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
        <div>
          <h1 style={{ fontSize: "2.4rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" }}>All Recipes</h1>
          <p style={{ color: "var(--c-text-muted)", fontSize: "0.95rem" }}>
            {recipes.length !== allRecipes.length
              ? `${recipes.length} of ${allRecipes.length} recipe${allRecipes.length === 1 ? "" : "s"}`
              : `${allRecipes.length} recipe${allRecipes.length === 1 ? "" : "s"}`}
            {totalPages > 1 && ` · page ${page} of ${totalPages}`}
          </p>
        </div>
      </div>

      {isMobile && showFilters && (
        <div style={{ marginBottom: "1rem" }}>
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            style={{
              padding: "0.5rem 1rem", borderRadius: "999px",
              border: `1.5px solid ${hasFilters ? "var(--c-accent)" : "var(--c-border)"}`,
              background: hasFilters ? "var(--c-tag-bg)" : "transparent",
              color: hasFilters ? "var(--c-accent)" : "var(--c-text-muted)",
              fontSize: "0.85rem", fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", gap: "0.4rem",
            }}
          >
            Filters {activeFilterCount > 0 && <span style={{ background: "var(--c-accent)", color: "#fff", borderRadius: "999px", fontSize: "0.68rem", padding: "1px 5px" }}>{activeFilterCount}</span>}
            <span style={{ fontSize: "0.7rem" }}>{filtersOpen ? "▲" : "▼"}</span>
          </button>
          {filtersOpen && (
            <div style={{ marginTop: "1rem", padding: "1rem", background: "var(--c-surface-alt)", borderRadius: "12px" }}>
              {sidebar}
            </div>
          )}
        </div>
      )}

      <div style={isMobile ? {} : { display: "flex", gap: "2.5rem", alignItems: "flex-start" }}>
        {!isMobile && showFilters && (
          <aside style={{
            width: "220px", flexShrink: 0,
            position: "sticky", top: "76px",
            background: "var(--c-surface-alt)",
            borderRadius: "14px",
            padding: "1.25rem",
            maxHeight: "calc(100vh - 96px)", overflowY: "auto",
          }}>
            {sidebar}
          </aside>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          {recipes.length === 0 ? (
            <div style={{ textAlign: "center", padding: "6rem 0", color: "var(--c-text-muted)" }}>
              <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>{hasFilters ? "🔍" : "🍳"}</div>
              <p>
                {hasFilters
                  ? "No recipes match the selected filters."
                  : <><br /><Link to="/add" style={{ color: "var(--c-accent)", fontWeight: 600, textDecoration: "none" }}>Add your first recipe →</Link></>
                }
              </p>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "0.6rem", marginBottom: "0.75rem" }}>
                <select
                  value={sort}
                  onChange={(e) => handleSortChange(e.target.value)}
                  style={{
                    padding: "0.32rem 0.6rem", border: "1px solid var(--c-border)", borderRadius: "8px",
                    background: "var(--c-surface)", color: "var(--c-text)",
                    fontSize: "0.8rem", cursor: "pointer", outline: "none",
                  }}
                >
                  <option value="az">A–Z</option>
                  <option value="za">Z–A</option>
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="quickest">Quickest</option>
                </select>
                {viewToggle}
              </div>
              {listView ? (
                <div style={{ borderRadius: "12px", overflow: "hidden", border: "1px solid var(--c-border)" }}>
                  {pagedRecipes.map((r) => <RecipeRow key={r.id} recipe={r} />)}
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.25rem" }}>
                  {pagedRecipes.map((r) => <RecipeCard key={r.id} recipe={r} onFavoriteChange={handleFavoriteChange} />)}
                </div>
              )}
              {totalPages > 1 && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", marginTop: "1.5rem" }}>
                  <button
                    onClick={() => setPage((p) => p - 1)} disabled={page === 1}
                    style={{ padding: "0.45rem 1rem", border: "1px solid var(--c-border)", borderRadius: "8px", background: "var(--c-surface)", color: page === 1 ? "var(--c-text-faint)" : "var(--c-text)", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: "0.875rem" }}
                  >← Prev</button>
                  <span style={{ fontSize: "0.875rem", color: "var(--c-text-muted)" }}>Page {page} of {totalPages}</span>
                  <button
                    onClick={() => setPage((p) => p + 1)} disabled={page === totalPages}
                    style={{ padding: "0.45rem 1rem", border: "1px solid var(--c-border)", borderRadius: "8px", background: "var(--c-surface)", color: page === totalPages ? "var(--c-text-faint)" : "var(--c-text)", cursor: page === totalPages ? "not-allowed" : "pointer", fontSize: "0.875rem" }}
                  >Next →</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
