import React, { useEffect, useState } from "react";
import TagPicker from "../components/TagPicker";
import InspiredFromPicker from "../components/InspiredFromPicker";
import CuisinePicker from "../components/CuisinePicker";
import CookbookPicker from "../components/CookbookPicker";
import { getRecipes, bulkUpdateRecipes } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem", color: "var(--c-text)" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  layout: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", alignItems: "start" },
  panel: { background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "16px", padding: "1.5rem" },
  panelTitle: { fontWeight: 700, fontSize: "1rem", marginBottom: "1rem", color: "var(--c-text)" },
  searchInput: {
    width: "100%", padding: "0.6rem 1rem", border: "1.5px solid var(--c-border)",
    borderRadius: "10px", fontSize: "0.9rem", background: "var(--c-input-bg)",
    color: "var(--c-text)", boxSizing: "border-box", marginBottom: "0.75rem",
  },
  selActions: { display: "flex", gap: "0.5rem", marginBottom: "0.75rem" },
  selBtn: {
    padding: "0.3rem 0.8rem", fontSize: "0.8rem", fontWeight: 600,
    border: "1px solid var(--c-border)", borderRadius: "8px",
    background: "transparent", color: "var(--c-text-muted)", cursor: "pointer",
  },
  recipeList: { maxHeight: "520px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "2px" },
  recipeRow: (selected) => ({
    display: "flex", alignItems: "flex-start", gap: "0.75rem", padding: "0.6rem 0.75rem",
    borderRadius: "8px", cursor: "pointer",
    background: selected ? "var(--c-tag-bg)" : "transparent",
    border: `1px solid ${selected ? "var(--c-accent)" : "transparent"}`,
    transition: "background 0.1s",
  }),
  checkbox: { marginTop: "2px", accentColor: "var(--c-accent)", width: "15px", height: "15px", flexShrink: 0, cursor: "pointer" },
  recipeTitle: (selected) => ({ fontSize: "0.9rem", fontWeight: selected ? 600 : 400, color: "var(--c-text)", lineHeight: 1.3 }),
  recipeMeta: { fontSize: "0.72rem", color: "var(--c-text-faint)", marginTop: "2px" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem", marginBottom: "1.25rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
  select: {
    padding: "0.6rem 1rem", border: "1.5px solid var(--c-border)", borderRadius: "10px",
    fontSize: "0.9rem", background: "var(--c-input-bg)", color: "var(--c-text)", cursor: "pointer",
  },
  radioRow: { display: "flex", gap: "1rem", marginBottom: "0.5rem" },
  radioLabel: { display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.85rem", color: "var(--c-text-muted)", cursor: "pointer" },
  timeRow: { display: "flex", alignItems: "center", gap: "0.5rem" },
  timeInput: {
    padding: "0.6rem 1rem", border: "1.5px solid var(--c-border)", borderRadius: "10px",
    fontSize: "0.9rem", background: "var(--c-input-bg)", color: "var(--c-text)", width: "100px",
  },
  clearBtn: {
    padding: "0.35rem 0.8rem", fontSize: "0.8rem", border: "1px solid var(--c-border)",
    borderRadius: "8px", background: "transparent", color: "var(--c-text-muted)", cursor: "pointer",
  },
  applyBtn: (disabled) => ({
    width: "100%", padding: "0.75rem", background: disabled ? "var(--c-border)" : "var(--c-accent)",
    color: disabled ? "var(--c-text-faint)" : "#fff", border: "none", borderRadius: "10px",
    fontWeight: 700, fontSize: "0.95rem", cursor: disabled ? "not-allowed" : "pointer", marginTop: "0.5rem",
  }),
  success: { color: "#2e7d32", background: "#f0faf0", border: "1px solid #b8ddb9", borderRadius: "8px", padding: "0.6rem 1rem", fontSize: "0.875rem", marginTop: "0.75rem" },
  error: { color: "#c0392b", background: "#fdf0f0", borderRadius: "8px", padding: "0.6rem 1rem", fontSize: "0.875rem", marginTop: "0.75rem" },
  divider: { border: "none", borderTop: "1px solid var(--c-border)", margin: "1rem 0" },
};

export default function BulkEdit() {
  const [recipes, setRecipes] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);

  // action state
  const [cookbookIds, setCookbookIds] = useState("");
  const [cookbookClear, setCookbookClear] = useState(false);
  const [cuisineVal, setCuisineVal] = useState("");
  const [tagsMode, setTagsMode] = useState("add"); // "add" | "replace"
  const [tagsVal, setTagsVal] = useState("");
  const [inspiredMode, setInspiredMode] = useState("add");
  const [inspiredVal, setInspiredVal] = useState("");
  const [timeVal, setTimeVal] = useState("");
  const [timeClear, setTimeClear] = useState(false);

  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState(null); // { ok: true, count } | { ok: false, msg }

  useEffect(() => {
    getRecipes()
      .then(setRecipes)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = recipes.filter((r) =>
    !search || r.title.toLowerCase().includes(search.toLowerCase())
  );

  function toggleRecipe(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function selectAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((r) => next.add(r.id));
      return next;
    });
  }

  function deselectAll() { setSelected(new Set()); }

  function reloadRecipes() {
    getRecipes().then(setRecipes).catch(() => {});
  }

  function hasChanges() {
    if (cookbookIds || cookbookClear) return true;
    if (cuisineVal) return true;
    if (tagsVal) return true;
    if (inspiredVal) return true;
    if (timeVal || timeClear) return true;
    return false;
  }

  async function handleApply() {
    if (!selected.size || !hasChanges()) return;
    setApplying(true);
    setResult(null);

    const payload = { ids: [...selected] };

    if (cookbookClear) {
      payload.cookbook_ids_set = [];
    } else if (cookbookIds) {
      payload.cookbook_ids_set = cookbookIds.split(",").map((x) => parseInt(x, 10)).filter(Boolean);
    }

    if (cuisineVal !== "") payload.cuisine = cuisineVal;

    if (tagsVal) {
      if (tagsMode === "replace") payload.tags_replace = tagsVal;
      else payload.tags_add = tagsVal;
    }

    if (inspiredVal) {
      if (inspiredMode === "replace") payload.inspired_from_replace = inspiredVal;
      else payload.inspired_from_add = inspiredVal;
    }

    if (timeClear) payload.time_minutes = -1;
    else if (timeVal) payload.time_minutes = parseInt(timeVal, 10);

    try {
      const data = await bulkUpdateRecipes(payload);
      setResult({ ok: true, count: data.updated });
      reloadRecipes();
      // reset form
      setCookbookIds("");
      setCookbookClear(false);
      setCuisineVal("");
      setTagsVal("");
      setInspiredVal("");
      setTimeVal("");
      setTimeClear(false);
      setSelected(new Set());
    } catch (err) {
      setResult({ ok: false, msg: err.message });
    } finally {
      setApplying(false);
    }
  }

  const isDisabled = !selected.size || !hasChanges() || applying;

  if (loading) return <p style={{ color: "var(--c-text-muted)", padding: "4rem 0", textAlign: "center" }}>Loading…</p>;

  return (
    <>
      <h1 style={S.heading}>Bulk Edit</h1>
      <p style={S.sub}>Select recipes then apply changes to all of them at once.</p>

      <div style={window.innerWidth < 768 ? { display: "flex", flexDirection: "column", gap: "1.5rem" } : S.layout}>

        {/* Recipe selector */}
        <div style={S.panel}>
          <div style={{ ...S.panelTitle, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Recipes</span>
            <span style={{ fontSize: "0.8rem", color: "var(--c-text-muted)", fontWeight: 400 }}>
              {selected.size} selected
            </span>
          </div>
          <input
            style={S.searchInput}
            placeholder="Search recipes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div style={S.selActions}>
            <button style={S.selBtn} type="button" onClick={selectAllVisible}>
              Select all{search ? " visible" : ""} ({filtered.length})
            </button>
            {selected.size > 0 && (
              <button style={S.selBtn} type="button" onClick={deselectAll}>Deselect all</button>
            )}
          </div>
          <div style={S.recipeList}>
            {filtered.length === 0 && (
              <p style={{ color: "var(--c-text-faint)", fontSize: "0.875rem", padding: "1rem 0", textAlign: "center" }}>No recipes found.</p>
            )}
            {filtered.map((r) => {
              const sel = selected.has(r.id);
              const meta = [
                r.cookbooks?.map((c) => c.name).join(", "),
                r.cuisine,
                r.tags,
              ].filter(Boolean).join(" · ");
              return (
                <div key={r.id} style={S.recipeRow(sel)} onClick={() => toggleRecipe(r.id)}>
                  <input
                    type="checkbox"
                    style={S.checkbox}
                    checked={sel}
                    onChange={() => toggleRecipe(r.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <div>
                    <div style={S.recipeTitle(sel)}>{r.title}</div>
                    {meta && <div style={S.recipeMeta}>{meta}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action panel */}
        <div style={S.panel}>
          <div style={S.panelTitle}>Apply to {selected.size} recipe{selected.size !== 1 ? "s" : ""}</div>

          <div style={S.field}>
            <label style={S.label}>Cookbooks <span style={{ fontWeight: 400, color: "var(--c-text-faint)", fontSize: "0.8rem" }}>(replaces existing)</span></label>
            <CookbookPicker
              value={cookbookClear ? "" : cookbookIds}
              onChange={(v) => { setCookbookIds(v); setCookbookClear(false); }}
            />
            <label style={{ ...S.radioLabel, marginTop: "0.5rem" }}>
              <input
                type="checkbox"
                checked={cookbookClear}
                onChange={(e) => { setCookbookClear(e.target.checked); if (e.target.checked) setCookbookIds(""); }}
              />
              <span style={{ fontSize: "0.85rem", color: "var(--c-text-muted)" }}>Remove from all cookbooks</span>
            </label>
          </div>

          <div style={S.field}>
            <label style={S.label}>Cuisine <span style={{ fontWeight: 400, color: "var(--c-text-faint)", fontSize: "0.8rem" }}>(replaces existing)</span></label>
            <CuisinePicker value={cuisineVal} onChange={setCuisineVal} />
          </div>

          <hr style={S.divider} />

          <div style={S.field}>
            <label style={S.label}>Tags</label>
            <div style={S.radioRow}>
              <label style={S.radioLabel}>
                <input type="radio" value="add" checked={tagsMode === "add"} onChange={() => setTagsMode("add")} />
                Add to existing
              </label>
              <label style={S.radioLabel}>
                <input type="radio" value="replace" checked={tagsMode === "replace"} onChange={() => setTagsMode("replace")} />
                Replace all
              </label>
            </div>
            <TagPicker value={tagsVal} onChange={setTagsVal} />
          </div>

          <div style={S.field}>
            <label style={S.label}>Inspired By</label>
            <div style={S.radioRow}>
              <label style={S.radioLabel}>
                <input type="radio" value="add" checked={inspiredMode === "add"} onChange={() => setInspiredMode("add")} />
                Add to existing
              </label>
              <label style={S.radioLabel}>
                <input type="radio" value="replace" checked={inspiredMode === "replace"} onChange={() => setInspiredMode("replace")} />
                Replace all
              </label>
            </div>
            <InspiredFromPicker value={inspiredVal} onChange={setInspiredVal} />
          </div>

          <hr style={S.divider} />

          <div style={S.field}>
            <label style={S.label}>Total time</label>
            <div style={S.timeRow}>
              <input
                style={S.timeInput}
                type="number"
                min="1"
                max="9999"
                placeholder="minutes"
                value={timeClear ? "" : timeVal}
                disabled={timeClear}
                onChange={(e) => { setTimeVal(e.target.value); setTimeClear(false); }}
              />
              <span style={{ fontSize: "0.875rem", color: "var(--c-text-muted)" }}>min</span>
              <label style={{ ...S.radioLabel, marginLeft: "0.5rem" }}>
                <input
                  type="checkbox"
                  checked={timeClear}
                  onChange={(e) => { setTimeClear(e.target.checked); if (e.target.checked) setTimeVal(""); }}
                />
                Clear
              </label>
            </div>
          </div>

          <button
            style={S.applyBtn(isDisabled)}
            type="button"
            disabled={isDisabled}
            onClick={handleApply}
          >
            {applying ? "Applying…" : `Apply to ${selected.size} recipe${selected.size !== 1 ? "s" : ""}`}
          </button>

          {result?.ok && (
            <p style={S.success}>✓ Updated {result.count} recipe{result.count !== 1 ? "s" : ""} successfully.</p>
          )}
          {result && !result.ok && (
            <p style={S.error}>Error: {result.msg}</p>
          )}
        </div>
      </div>
    </>
  );
}
