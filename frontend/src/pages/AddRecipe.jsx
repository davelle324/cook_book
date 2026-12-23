import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import VideoImport from "../components/InstagramImport";
import TagPicker from "../components/TagPicker";
import CookbookPicker from "../components/CookbookPicker";
import InspiredFromPicker from "../components/InspiredFromPicker";
import CuisinePicker from "../components/CuisinePicker";
import { createManualRecipe } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  tabs: { display: "flex", borderBottom: "2px solid var(--c-border)", marginBottom: "2rem" },
  tab: (active) => ({
    padding: "0.65rem 1.5rem",
    background: "transparent",
    border: "none",
    borderBottom: `2px solid ${active ? "var(--c-accent)" : "transparent"}`,
    marginBottom: "-2px",
    cursor: "pointer",
    fontWeight: active ? 600 : 400,
    color: active ? "var(--c-accent)" : "var(--c-text-muted)",
    fontSize: "0.925rem",
    transition: "color 0.15s",
  }),
  form: { display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: "580px" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
  optional: { fontWeight: 400, color: "var(--c-text-faint)", fontSize: "0.8rem" },
  input: {
    padding: "0.65rem 1rem", border: "1.5px solid var(--c-border)",
    borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", transition: "border-color 0.15s",
    color: "var(--c-text)",
  },
  textarea: {
    padding: "0.65rem 1rem", border: "1.5px solid var(--c-border)",
    borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)",
    resize: "vertical", minHeight: "100px", transition: "border-color 0.15s",
    color: "var(--c-text)",
  },
  hint: { fontSize: "0.78rem", color: "var(--c-text-faint)" },
  fileWrap: {
    border: "2px dashed var(--c-border)", borderRadius: "12px",
    padding: "1.5rem", textAlign: "center", cursor: "pointer",
    background: "var(--c-surface-alt)", transition: "border-color 0.15s",
  },
  fileHint: { fontSize: "0.85rem", color: "var(--c-text-faint)", marginTop: "0.4rem" },
  btn: {
    padding: "0.75rem 1.75rem", background: "var(--c-accent)", color: "#fff",
    border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.95rem",
    cursor: "pointer", alignSelf: "flex-start", letterSpacing: "0.01em",
  },
  error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.6rem 0.9rem", background: "#fdf0f0", borderRadius: "8px" },
};

function ManualForm() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({ title: "", description: "", ingredients: "", steps: "", tags: "", cookbook_ids: "", time_minutes: "", inspired_from: "", cuisine: "" });
  const [files, setFiles] = useState([]);

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const fd = new FormData();
    fd.append("title", fields.title);
    if (fields.description) fd.append("description", fields.description);
    if (fields.ingredients) fd.append("ingredients", fields.ingredients);
    if (fields.steps) fd.append("steps", fields.steps);
    if (fields.tags) fd.append("tags", fields.tags);
    if (fields.cookbook_ids) fd.append("cookbook_ids_str", fields.cookbook_ids);
    if (fields.time_minutes) fd.append("time_minutes_str", fields.time_minutes);
    if (fields.inspired_from) fd.append("inspired_from", fields.inspired_from);
    if (fields.cuisine) fd.append("cuisine", fields.cuisine);
    for (const f of files) fd.append("files", f);
    try {
      const recipe = await createManualRecipe(fd);
      navigate(`/recipe/${recipe.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form style={S.form} onSubmit={handleSubmit}>
      <div style={S.field}>
        <label style={S.label}>Title</label>
        <input style={S.input} type="text" required value={fields.title} onChange={set("title")} placeholder="e.g. Grandma's pasta" />
      </div>
      <div style={S.field}>
        <label style={S.label}>Description <span style={S.optional}>optional</span></label>
        <textarea style={S.textarea} value={fields.description} onChange={set("description")} placeholder="Notes, backstory, tips…" />
      </div>
      <div style={S.field}>
        <label style={S.label}>Ingredients <span style={S.optional}>optional</span></label>
        <textarea style={S.textarea} value={fields.ingredients} onChange={set("ingredients")} placeholder={"2 cups flour\n1 tsp salt\n..."} />
        <p style={S.hint}>One ingredient per line</p>
      </div>
      <div style={S.field}>
        <label style={S.label}>Steps <span style={S.optional}>optional</span></label>
        <textarea style={S.textarea} value={fields.steps} onChange={set("steps")} placeholder={"Mix dry ingredients\nAdd wet ingredients\n..."} />
        <p style={S.hint}>One step per line</p>
      </div>
      <div style={S.field}>
        <label style={S.label}>Tags <span style={S.optional}>optional</span></label>
        <TagPicker value={fields.tags} onChange={(v) => setFields((f) => ({ ...f, tags: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Cookbook <span style={S.optional}>optional</span></label>
        <CookbookPicker value={fields.cookbook_ids} onChange={(v) => setFields((f) => ({ ...f, cookbook_ids: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Total time <span style={S.optional}>optional</span></label>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <input style={{ ...S.input, width: "100px" }} type="number" min="1" max="9999" placeholder="45"
            value={fields.time_minutes} onChange={set("time_minutes")} />
          <span style={{ fontSize: "0.875rem", color: "var(--c-text-muted)" }}>minutes</span>
        </div>
      </div>
      <div style={S.field}>
        <label style={S.label}>Inspired from <span style={S.optional}>optional</span></label>
        <InspiredFromPicker value={fields.inspired_from} onChange={(v) => setFields((f) => ({ ...f, inspired_from: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Cuisine <span style={S.optional}>optional</span></label>
        <CuisinePicker value={fields.cuisine} onChange={(v) => setFields((f) => ({ ...f, cuisine: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Photos / Videos <span style={S.optional}>optional</span></label>
        <label style={S.fileWrap}>
          <div style={{ fontSize: "1.75rem", marginBottom: "0.4rem" }}>📷</div>
          <div style={{ fontSize: "0.9rem", fontWeight: 500, color: "var(--c-text-muted)" }}>
            {files.length > 0 ? `${files.length} file${files.length > 1 ? "s" : ""} selected` : "Click to upload photos or video"}
          </div>
          <p style={S.fileHint}>JPG, PNG, MP4, MOV…</p>
          <input type="file" accept="image/*,video/*" multiple style={{ display: "none" }}
            onChange={(e) => setFiles(Array.from(e.target.files))} />
        </label>
      </div>
      {error && <p style={S.error}>{error}</p>}
      <button style={S.btn} className="btn-primary" type="submit" disabled={loading}>
        {loading ? "Saving…" : "Save Recipe"}
      </button>
    </form>
  );
}

export default function AddRecipe() {
  const [tab, setTab] = useState("import");

  return (
    <>
      <h1 style={S.heading}>Add Recipe</h1>
      <p style={S.sub}>Save a recipe from the web or enter one manually.</p>
      <div style={S.tabs}>
        <button style={S.tab(tab === "import")} className="tab-btn" onClick={() => setTab("import")}>
          Import from URL
        </button>
        <button style={S.tab(tab === "manual")} className="tab-btn" onClick={() => setTab("manual")}>
          Add Manually
        </button>
      </div>
      {tab === "import" ? <VideoImport /> : <ManualForm />}
    </>
  );
}
