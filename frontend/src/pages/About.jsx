import React, { useEffect, useState } from "react";
import { getSetting, isLoggedIn, updateSetting } from "../api";

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.5rem" },
  blurb: { fontSize: "1rem", lineHeight: 1.8, color: "var(--c-text-secondary)", whiteSpace: "pre-wrap", maxWidth: "680px" },
  empty: { fontSize: "0.95rem", color: "var(--c-text-faint)", fontStyle: "italic" },
  textarea: {
    width: "100%", maxWidth: "680px", minHeight: "160px",
    padding: "0.75rem 1rem", border: "1.5px solid var(--c-border)",
    borderRadius: "10px", fontSize: "0.95rem", background: "var(--c-input-bg)",
    color: "var(--c-text)", resize: "vertical", lineHeight: 1.7, boxSizing: "border-box",
  },
  btn: {
    padding: "0.6rem 1.5rem", background: "var(--c-accent)", color: "#fff",
    border: "none", borderRadius: "999px", fontWeight: 600,
    fontSize: "0.875rem", cursor: "pointer",
  },
  cancelBtn: {
    padding: "0.6rem 1.5rem", background: "transparent", color: "var(--c-text-muted)",
    border: "1.5px solid var(--c-border)", borderRadius: "999px", fontWeight: 600,
    fontSize: "0.875rem", cursor: "pointer",
  },
  editBtn: {
    marginTop: "1.25rem", padding: "0.5rem 1.1rem", background: "transparent",
    color: "var(--c-accent)", border: "1.5px solid var(--c-border)", borderRadius: "999px",
    fontWeight: 600, fontSize: "0.8rem", cursor: "pointer",
  },
  divider: { border: "none", borderTop: "1px solid var(--c-border)", margin: "2rem 0" },
};

export default function About() {
  const loggedIn = isLoggedIn();
  const [blurb, setBlurb] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getSetting("about_blurb").then((v) => {
      setBlurb(v);
      setDraft(v || "");
    });
  }, []);

  async function handleSave() {
    setError("");
    setSaving(true);
    try {
      await updateSetting("about_blurb", draft);
      setBlurb(draft);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setDraft(blurb || "");
    setEditing(false);
    setError("");
  }

  return (
    <>
      <h1 style={S.heading}>About</h1>
      <hr style={S.divider} />

      {editing ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: "680px" }}>
          <textarea
            style={S.textarea}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a little something about this cookbook…"
            autoFocus
          />
          {error && <p style={{ color: "#c0392b", fontSize: "0.875rem" }}>{error}</p>}
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button style={S.btn} onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button style={S.cancelBtn} onClick={handleCancel}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {blurb
            ? <p style={S.blurb}>{blurb}</p>
            : <p style={S.empty}>{loggedIn ? "No blurb yet — click Edit to add one." : "Nothing here yet."}</p>
          }
          {loggedIn && (
            <button style={S.editBtn} onClick={() => setEditing(true)}>Edit</button>
          )}
        </>
      )}
    </>
  );
}
