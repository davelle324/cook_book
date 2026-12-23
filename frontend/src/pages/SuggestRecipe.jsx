import React, { useState } from "react";
import TagPicker from "../components/TagPicker";
import InspiredFromPicker from "../components/InspiredFromPicker";
import CuisinePicker from "../components/CuisinePicker";
import { suggestRecipe, previewUrl } from "../api";
import { useDark } from "../context/DarkModeContext";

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
    borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)",
  },
  textarea: {
    padding: "0.65rem 1rem", border: "1.5px solid var(--c-border)",
    borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)",
    resize: "vertical", minHeight: "100px",
  },
  hint: { fontSize: "0.78rem", color: "var(--c-text-faint)" },
  fileWrap: {
    border: "2px dashed var(--c-border)", borderRadius: "12px",
    padding: "1.5rem", textAlign: "center", cursor: "pointer",
    background: "var(--c-surface-alt)",
  },
  fileHint: { fontSize: "0.85rem", color: "var(--c-text-faint)", marginTop: "0.4rem" },
  btn: {
    padding: "0.75rem 1.75rem", background: "var(--c-accent)", color: "#fff",
    border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.95rem",
    cursor: "pointer", alignSelf: "flex-start",
  },
  error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.6rem 0.9rem", background: "#fdf0f0", borderRadius: "8px" },
  success: { color: "#2e7d32", fontSize: "0.95rem", padding: "1rem", background: "#f0faf0", borderRadius: "10px", border: "1px solid #b8ddb9" },
  sources: { display: "flex", gap: "0.6rem", flexWrap: "wrap" },
  chip: (color) => ({ background: color, padding: "3px 10px", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }),
};

function UrlSuggestForm() {
  const { isDark } = useDark();
  const [url, setUrl] = useState("");
  const [suggestedBy, setSuggestedBy] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // step 2 state
  const [preview, setPreview] = useState(null); // { title, description, source_type }
  const [fields, setFields] = useState({ title: "", description: "", ingredients: "", steps: "", tags: "", inspired_from: "", cuisine: "", time_minutes: "" });
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState(false);

  const setField = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  async function handleFetch(e) {
    e.preventDefault();
    setFetchError("");
    setFetching(true);
    try {
      const data = await previewUrl(url.trim());
      setPreview(data);
      setFields((f) => ({ ...f, title: data.title || "", description: data.description || "" }));
    } catch (err) {
      setFetchError(err.message);
    } finally {
      setFetching(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");
    setSubmitting(true);
    const fd = new FormData();
    fd.append("title", fields.title);
    if (fields.description) fd.append("description", fields.description);
    if (fields.ingredients) fd.append("ingredients", fields.ingredients);
    if (fields.steps) fd.append("steps", fields.steps);
    if (fields.tags) fd.append("tags", fields.tags);
    if (fields.inspired_from) fd.append("inspired_from", fields.inspired_from);
    if (fields.cuisine) fd.append("cuisine", fields.cuisine);
    if (fields.time_minutes) fd.append("time_minutes_str", fields.time_minutes);
    if (suggestedBy.trim()) fd.append("suggested_by", suggestedBy.trim());
    fd.append("source_url", url.trim());
    if (preview?.source_type) fd.append("source_type", preview.source_type);
    for (const f of files) fd.append("files", f);
    try {
      await suggestRecipe(fd);
      setDone(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return <p style={S.success}>Thanks for the suggestion! It will be reviewed before appearing in the cookbook.</p>;
  }

  if (!preview) {
    return (
      <form style={S.form} onSubmit={handleFetch}>
        <div style={S.field}>
          <label style={S.label}>URL</label>
          <input style={{ ...S.input, background: isDark ? "#2a2520" : "#fff", color: isDark ? "#f0ebe3" : "#2c2420", borderColor: isDark ? "#3a3530" : "#e8e0d6" }} type="url" required value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.instagram.com/reel/... or https://www.youtube.com/watch?v=..." />
          <div style={S.sources}>
            <span style={{ ...S.chip(isDark ? "#3d1530" : "#fce8f3"), color: isDark ? "#e888c8" : "#9b2c6a" }}>📸 Instagram</span>
            <span style={{ ...S.chip(isDark ? "#3d1818" : "#fee8e8"), color: isDark ? "#e88888" : "#c0392b" }}>▶️ YouTube</span>
          </div>
        </div>
        <div style={S.field}>
          <label style={S.label}>Your name <span style={S.optional}>optional</span></label>
          <input style={{ ...S.input, background: isDark ? "#2a2520" : "#fff", color: isDark ? "#f0ebe3" : "#2c2420", borderColor: isDark ? "#3a3530" : "#e8e0d6" }} type="text" value={suggestedBy} onChange={(e) => setSuggestedBy(e.target.value)}
            placeholder="e.g. Grandma" />
        </div>
        {fetchError && <p style={S.error}>{fetchError}</p>}
        <button style={S.btn} type="submit" disabled={fetching}>
          {fetching ? "Fetching…" : "Next"}
        </button>
      </form>
    );
  }

  return (
    <form style={S.form} onSubmit={handleSubmit}>
      <button type="button" onClick={() => setPreview(null)}
        style={{ background: "none", border: "none", color: "var(--c-accent)", cursor: "pointer", fontWeight: 600, fontSize: "0.875rem", alignSelf: "flex-start", padding: 0, marginBottom: "-0.5rem" }}>
        ← Back
      </button>
      <div style={S.field}>
        <label style={S.label}>Title</label>
        <input style={S.input} type="text" required value={fields.title} onChange={setField("title")} placeholder="e.g. Lemon pasta" />
      </div>
      <div style={S.field}>
        <label style={S.label}>Description <span style={S.optional}>optional</span></label>
        <textarea style={S.textarea} value={fields.description} onChange={setField("description")} placeholder="Notes, backstory, tips…" />
      </div>
      <div style={S.field}>
        <label style={S.label}>Ingredients <span style={S.optional}>optional</span></label>
        <textarea style={S.textarea} value={fields.ingredients} onChange={setField("ingredients")} placeholder={"2 cups flour\n1 tsp salt\n..."} />
        <p style={S.hint}>One ingredient per line</p>
      </div>
      <div style={S.field}>
        <label style={S.label}>Steps <span style={S.optional}>optional</span></label>
        <textarea style={S.textarea} value={fields.steps} onChange={setField("steps")} placeholder={"Mix dry ingredients\nAdd wet ingredients\n..."} />
        <p style={S.hint}>One step per line</p>
      </div>
      <div style={S.field}>
        <label style={S.label}>Tags <span style={S.optional}>optional</span></label>
        <TagPicker value={fields.tags} onChange={(v) => setFields((f) => ({ ...f, tags: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Inspired By <span style={S.optional}>optional</span></label>
        <InspiredFromPicker value={fields.inspired_from} onChange={(v) => setFields((f) => ({ ...f, inspired_from: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Cuisine <span style={S.optional}>optional</span></label>
        <CuisinePicker value={fields.cuisine} onChange={(v) => setFields((f) => ({ ...f, cuisine: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Total time <span style={S.optional}>optional</span></label>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <input style={{ ...S.input, width: "100px" }} type="number" min="1" max="9999" placeholder="45"
            value={fields.time_minutes} onChange={(e) => setFields((f) => ({ ...f, time_minutes: e.target.value }))} />
          <span style={{ fontSize: "0.875rem", color: "var(--c-text-muted)" }}>minutes</span>
        </div>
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
      {submitError && <p style={S.error}>{submitError}</p>}
      <button style={S.btn} type="submit" disabled={submitting}>
        {submitting ? "Submitting…" : "Submit Suggestion"}
      </button>
    </form>
  );
}

function ManualSuggestForm() {
  const [fields, setFields] = useState({ title: "", description: "", ingredients: "", steps: "", tags: "", inspired_from: "", cuisine: "", time_minutes: "", suggested_by: "" });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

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
    if (fields.inspired_from) fd.append("inspired_from", fields.inspired_from);
    if (fields.cuisine) fd.append("cuisine", fields.cuisine);
    if (fields.time_minutes) fd.append("time_minutes_str", fields.time_minutes);
    if (fields.suggested_by) fd.append("suggested_by", fields.suggested_by);
    for (const f of files) fd.append("files", f);
    try {
      await suggestRecipe(fd);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return <p style={S.success}>Thanks for the suggestion! It will be reviewed before appearing in the cookbook.</p>;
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
        <label style={S.label}>Inspired By <span style={S.optional}>optional</span></label>
        <InspiredFromPicker value={fields.inspired_from} onChange={(v) => setFields((f) => ({ ...f, inspired_from: v }))} />
      </div>
      <div style={S.field}>
        <label style={S.label}>Cuisine <span style={S.optional}>optional</span></label>
        <CuisinePicker value={fields.cuisine} onChange={(v) => setFields((f) => ({ ...f, cuisine: v }))} />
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
      <div style={S.field}>
        <label style={S.label}>Your name <span style={S.optional}>optional</span></label>
        <input style={S.input} type="text" value={fields.suggested_by} onChange={set("suggested_by")} placeholder="e.g. Grandma" />
      </div>
      {error && <p style={S.error}>{error}</p>}
      <button style={S.btn} type="submit" disabled={loading}>
        {loading ? "Submitting…" : "Submit Suggestion"}
      </button>
    </form>
  );
}

export default function SuggestRecipe() {
  const [tab, setTab] = useState("import");

  return (
    <>
      <h1 style={S.heading}>Suggest a Recipe</h1>
      <p style={S.sub}>Know a great recipe? Share it and it may appear in the cookbook.</p>
      <div style={S.tabs}>
        <button style={S.tab(tab === "import")} onClick={() => setTab("import")}>
          From URL
        </button>
        <button style={S.tab(tab === "manual")} onClick={() => setTab("manual")}>
          Enter Manually
        </button>
      </div>
      {tab === "import" ? <UrlSuggestForm /> : <ManualSuggestForm />}
    </>
  );
}
