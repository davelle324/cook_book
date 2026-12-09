import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RecipeCard from "../components/RecipeCard";
import { getRecipes } from "../api";

const S = {
  header: {
    marginBottom: "1.5rem",
    paddingBottom: "1.5rem",
    borderBottom: "1px solid #e8e0d6",
  },
  h1: {
    fontSize: "2.4rem",
    fontWeight: 800,
    letterSpacing: "-0.02em",
    marginBottom: "0.25rem",
  },
  subtitle: { color: "#8a7f74", fontSize: "0.95rem" },
  filterRow: {
    display: "flex",
    gap: "0.5rem",
    flexWrap: "wrap",
    marginBottom: "1.75rem",
    alignItems: "center",
  },
  filterLabel: { fontSize: "0.8rem", fontWeight: 600, color: "#8a7f74", marginRight: "0.25rem" },
  chip: (active) => ({
    padding: "0.3rem 0.9rem",
    borderRadius: "999px",
    border: `1.5px solid ${active ? "#c45c26" : "#e8e0d6"}`,
    background: active ? "#c45c26" : "#fff",
    color: active ? "#fff" : "#6b5e58",
    fontSize: "0.8rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s",
  }),
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
    gap: "1.5rem",
  },
  empty: {
    textAlign: "center",
    padding: "6rem 0",
    color: "#8a7f74",
  },
  emptyIcon: { fontSize: "3.5rem", marginBottom: "1rem" },
  emptyLink: { color: "#c45c26", fontWeight: 600, textDecoration: "none" },
  error: { color: "#c0392b" },
  loading: { color: "#8a7f74", padding: "4rem 0", textAlign: "center" },
};

export default function Home() {
  const [allRecipes, setAllRecipes] = useState([]);
  const [activeTags, setActiveTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getRecipes()
      .then(setAllRecipes)
      .catch(() => setError("Could not load recipes. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={S.loading}>Loading your cookbook…</p>;
  if (error) return <p style={S.error}>{error}</p>;

  const allTags = [...new Set(
    allRecipes.flatMap((r) => r.tags ? r.tags.split(",").map((t) => t.trim()).filter(Boolean) : [])
  )].sort();

  function toggleTag(tag) {
    setActiveTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  const recipes = activeTags.length === 0
    ? allRecipes
    : allRecipes.filter((r) => {
        const recipeTags = r.tags ? r.tags.split(",").map((t) => t.trim()) : [];
        return activeTags.every((t) => recipeTags.includes(t));
      });

  return (
    <>
      <div style={S.header}>
        <h1 style={S.h1}>My Recipes</h1>
        <p style={S.subtitle}>
          {allRecipes.length === 0 ? "No recipes yet" : `${allRecipes.length} recipe${allRecipes.length === 1 ? "" : "s"}`}
        </p>
      </div>

      {allTags.length > 0 && (
        <div style={S.filterRow}>
          <span style={S.filterLabel}>Filter:</span>
          <button style={S.chip(activeTags.length === 0)} onClick={() => setActiveTags([])}>All</button>
          {allTags.map((t) => (
            <button key={t} style={S.chip(activeTags.includes(t))} onClick={() => toggleTag(t)}>
              {t}
            </button>
          ))}
        </div>
      )}

      {recipes.length === 0 ? (
        <div style={S.empty}>
          <div style={S.emptyIcon}>{activeTags.length > 0 ? "🔍" : "🍳"}</div>
          <p>
            {activeTags.length > 0
              ? <>No recipes match <strong>{activeTags.join(" + ")}</strong>.</>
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
