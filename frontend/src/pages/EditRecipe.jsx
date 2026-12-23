import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import TagPicker from "../components/TagPicker";
import CookbookPicker from "../components/CookbookPicker";
import InspiredFromPicker from "../components/InspiredFromPicker";
import CuisinePicker from "../components/CuisinePicker";
import { getRecipe, updateRecipe, deleteMedia, setPrimaryMedia, mediaUrl } from "../api";

const S = {
  back: { textDecoration: "none", color: "var(--c-text-muted)", fontSize: "0.875rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", marginBottom: "2rem" },
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  form: { display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: "580px" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
  optional: { fontWeight: 400, color: "var(--c-text-faint)", fontSize: "0.8rem" },
  input: { padding: "0.65rem 1rem", border: "1.5px solid var(--c-border)", borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)" },
  textarea: { padding: "0.65rem 1rem", border: "1.5px solid var(--c-border)", borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)", color: "var(--c-text)", resize: "vertical", minHeight: "100px" },
  hint: { fontSize: "0.78rem", color: "var(--c-text-faint)" },
  existingMedia: { display: "flex", gap: "0.75rem", flexWrap: "wrap" },
  thumb: { width: "80px", height: "80px", objectFit: "cover", borderRadius: "8px", border: "2px solid var(--c-border)" },
  fileWrap: { border: "2px dashed var(--c-border)", borderRadius: "12px", padding: "1.25rem", textAlign: "center", cursor: "pointer", background: "var(--c-surface-alt)" },
  fileHint: { fontSize: "0.85rem", color: "var(--c-text-faint)", marginTop: "0.3rem" },
  btn: { padding: "0.75rem 1.75rem", background: "var(--c-accent)", color: "#fff", border: "none", borderRadius: "999px", fontWeight: 600, fontSize: "0.95rem", cursor: "pointer", alignSelf: "flex-start" },
  error: { color: "#c0392b", fontSize: "0.875rem", padding: "0.6rem 0.9rem", background: "#fdf0f0", borderRadius: "8px" },
};

export default function EditRecipe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [fields, setFields] = useState({ title: "", description: "", ingredients: "", steps: "", tags: "", cookbook_ids: "", time_minutes: "", inspired_from: "", cuisine: "" });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getRecipe(id).then((r) => {
      setRecipe(r);
      setFields({
        title: r.title || "",
        description: r.description || "",
        ingredients: r.ingredients || "",
        steps: r.steps || "",
        tags: r.tags || "",
        cookbook_ids: r.cookbooks?.map((c) => String(c.id)).join(",") || "",
        time_minutes: r.time_minutes ? String(r.time_minutes) : "",
        inspired_from: r.inspired_from || "",
        cuisine: r.cuisine || "",
      });
    }).catch(() => setError("Recipe not found."));
  }, [id]);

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
    fd.append("cookbook_ids_str", fields.cookbook_ids || "");
    if (fields.time_minutes) fd.append("time_minutes_str", fields.time_minutes);
    if (fields.inspired_from) fd.append("inspired_from", fields.inspired_from);
    if (fields.cuisine) fd.append("cuisine", fields.cuisine);
    for (const f of files) fd.append("files", f);
    try {
      await updateRecipe(id, fd);
      navigate(`/recipe/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (error && !recipe) return <p style={{ color: "#c0392b" }}>{error}</p>;
  if (!recipe) return <p style={{ color: "var(--c-text-muted)", padding: "4rem 0", textAlign: "center" }}>Loading…</p>;

  return (
    <>
      <Link to={`/recipe/${id}`} style={S.back} className="back-link">← Back to recipe</Link>
      <h1 style={S.heading}>Edit Recipe</h1>
      <p style={S.sub}>Changes are saved immediately.</p>
      <form style={S.form} onSubmit={handleSubmit}>
        <div style={S.field}>
          <label style={S.label}>Title</label>
          <input style={S.input} type="text" required value={fields.title} onChange={set("title")} />
        </div>
        <div style={S.field}>
          <label style={S.label}>Description <span style={S.optional}>optional</span></label>
          <textarea style={S.textarea} value={fields.description} onChange={set("description")} />
        </div>
        <div style={S.field}>
          <label style={S.label}>Ingredients <span style={S.optional}>optional</span></label>
          <textarea style={S.textarea} value={fields.ingredients} onChange={set("ingredients")} />
          <p style={S.hint}>One ingredient per line</p>
        </div>
        <div style={S.field}>
          <label style={S.label}>Steps <span style={S.optional}>optional</span></label>
          <textarea style={S.textarea} value={fields.steps} onChange={set("steps")} />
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

        {recipe.media.length > 0 && (
          <div style={S.field}>
            <label style={S.label}>Existing media</label>
            <div style={S.existingMedia}>
              {recipe.media.map((m) => (
                <div key={m.id} style={{ position: "relative" }}>
                  {m.media_type === "video"
                    ? <video src={mediaUrl(m.filename)} style={S.thumb} muted />
                    : <img src={mediaUrl(m.filename)} alt="" style={S.thumb} />
                  }
                  <button
                    type="button"
                    title="Remove"
                    onClick={async () => {
                      if (!window.confirm("Remove this photo?")) return;
                      await deleteMedia(m.id);
                      setRecipe((r) => ({ ...r, media: r.media.filter((x) => x.id !== m.id) }));
                    }}
                    style={{
                      position: "absolute", top: "-8px", right: "-8px",
                      background: "#c0392b", border: "none", borderRadius: "50%",
                      width: "26px", height: "26px", color: "#fff", fontSize: "0.75rem",
                      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                      touchAction: "manipulation",
                    }}
                  >✕</button>
                  <button
                    type="button"
                    title={m.is_primary ? "Current thumbnail" : "Set as thumbnail"}
                    onClick={async () => {
                      if (m.is_primary) return;
                      await setPrimaryMedia(m.id);
                      setRecipe((r) => ({ ...r, media: r.media.map((x) => ({ ...x, is_primary: x.id === m.id })) }));
                    }}
                    style={{
                      position: "absolute", bottom: "-8px", left: "-8px",
                      background: "var(--c-surface)", border: "none", borderRadius: "50%",
                      width: "26px", height: "26px", fontSize: "0.85rem",
                      cursor: m.is_primary ? "default" : "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      touchAction: "manipulation", boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                      color: m.is_primary ? "#f5a623" : "#aaa",
                    }}
                  >{m.is_primary ? "★" : "☆"}</button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={S.field}>
          <label style={S.label}>Add more photos / videos <span style={S.optional}>optional</span></label>
          <label style={S.fileWrap}>
            <div style={{ fontSize: "1.5rem", marginBottom: "0.3rem" }}>📷</div>
            <div style={{ fontSize: "0.9rem", fontWeight: 500, color: "var(--c-text-muted)" }}>
              {files.length > 0 ? `${files.length} file${files.length > 1 ? "s" : ""} queued — click to add more` : "Click to upload"}
            </div>
            <p style={S.fileHint}>Select multiple files at once, or click again to add more</p>
            <input type="file" accept="image/*,video/*" multiple style={{ display: "none" }}
              onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files)])} />
          </label>
          {files.length > 0 && (
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
              {files.map((f, i) => (
                <div key={i} style={{ position: "relative" }}>
                  <div style={{ fontSize: "0.72rem", color: "var(--c-text-muted)", background: "var(--c-tag-bg)", borderRadius: "6px", padding: "3px 8px", maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {f.name}
                  </div>
                  <button onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                    style={{ position: "absolute", top: "-6px", right: "-6px", background: "var(--c-border)", border: "none", borderRadius: "50%", width: "16px", height: "16px", cursor: "pointer", fontSize: "0.6rem", lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && <p style={S.error}>{error}</p>}
        <button style={S.btn} className="btn-primary" type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </>
  );
}
