import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getCookbook, getRecipes } from "../api";
import RecipeCard from "../components/RecipeCard";

const PAGE_SIZE = 24;

function sortRecipes(recipes, sort) {
  return [...recipes].sort((a, b) => {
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
}

export default function CookbookDetail() {
  const { id } = useParams();
  const [cookbook, setCookbook] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [sort, setSort] = useState("az");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [sort]);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    Promise.all([getCookbook(id), getRecipes()])
      .then(([cb, all]) => {
        setCookbook(cb);
        setRecipes(all.filter((r) => r.cookbooks?.some((c) => c.id === parseInt(id, 10))));
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (notFound) return (
    <>
      <Link to="/cookbooks" style={{ textDecoration: "none", color: "var(--c-text-muted)", fontSize: "0.875rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", marginBottom: "2rem" }}>← All Cookbooks</Link>
      <p style={{ color: "var(--c-text-muted)" }}>Cookbook not found.</p>
    </>
  );

  if (loading) return <p style={{ color: "var(--c-text-muted)", padding: "4rem 0", textAlign: "center" }}>Loading…</p>;

  const sorted = sortRecipes(recipes, sort);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pageBtnStyle = (disabled) => ({
    padding: "0.45rem 1rem", border: "1px solid var(--c-border)", borderRadius: "8px",
    background: "var(--c-surface)", color: disabled ? "var(--c-text-faint)" : "var(--c-text)",
    cursor: disabled ? "not-allowed" : "pointer", fontSize: "0.875rem",
  });

  return (
    <>
      <Link to="/cookbooks" style={{ textDecoration: "none", color: "var(--c-text-muted)", fontSize: "0.875rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", marginBottom: "2rem" }} className="back-link">
        ← All Cookbooks
      </Link>

      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem", color: "var(--c-text)", fontFamily: "'Playfair Display', Georgia, serif" }}>
          {cookbook.name}
        </h1>
        {cookbook.description && (
          <p style={{ color: "var(--c-text-muted)", fontSize: "0.95rem", marginTop: "0.25rem" }}>{cookbook.description}</p>
        )}
        <p style={{ color: "var(--c-text-faint)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
          {recipes.length} recipe{recipes.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <p style={{ color: "var(--c-text-muted)", fontSize: "0.9rem" }}>
          {recipes.length === 0 ? "No recipes yet." : `${recipes.length} recipe${recipes.length !== 1 ? "s" : ""}${totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}`}
        </p>
        {recipes.length > 0 && (
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            style={{ padding: "0.4rem 0.75rem", border: "1px solid var(--c-border)", borderRadius: "8px", background: "var(--c-input-bg)", color: "var(--c-text)", fontSize: "0.875rem", cursor: "pointer" }}
          >
            <option value="az">A–Z</option>
            <option value="za">Z–A</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="quickest">Quickest</option>
          </select>
        )}
      </div>

      {/* Grid */}
      {paged.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.5rem" }}>
          {paged.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      ) : (
        <p style={{ color: "var(--c-text-muted)", textAlign: "center", padding: "3rem 0" }}>No recipes in this cookbook yet.</p>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", marginTop: "2.5rem" }}>
          <button onClick={() => setPage((p) => p - 1)} disabled={page === 1} style={pageBtnStyle(page === 1)}>← Prev</button>
          <span style={{ fontSize: "0.875rem", color: "var(--c-text-muted)" }}>Page {page} of {totalPages}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={page === totalPages} style={pageBtnStyle(page === totalPages)}>Next →</button>
        </div>
      )}
    </>
  );
}
