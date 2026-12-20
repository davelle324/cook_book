import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../api";

const S = {
  wrap: {
    maxWidth: "400px",
    margin: "6rem auto",
    padding: "2.5rem",
    background: "var(--c-surface)",
    borderRadius: "16px",
    border: "1px solid var(--c-border)",
    boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
  },
  h1: { fontSize: "1.6rem", fontWeight: 800, marginBottom: "0.25rem", color: "var(--c-text)" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.9rem", marginBottom: "1.75rem" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem", marginBottom: "1.25rem" },
  label: { fontWeight: 600, fontSize: "0.85rem", color: "var(--c-text)" },
  input: {
    padding: "0.65rem 1rem",
    border: "1.5px solid var(--c-border)",
    borderRadius: "10px",
    fontSize: "0.95rem",
    background: "var(--c-input-bg)",
    color: "var(--c-text)",
  },
  btn: {
    width: "100%",
    padding: "0.75rem",
    background: "var(--c-accent)",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    fontWeight: 600,
    fontSize: "0.95rem",
    cursor: "pointer",
  },
  error: {
    color: "#c0392b",
    fontSize: "0.875rem",
    padding: "0.6rem 0.9rem",
    background: "#fdf0f0",
    borderRadius: "8px",
    marginBottom: "1rem",
  },
};

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(password);
      navigate("/");
    } catch {
      setError("Wrong password. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={S.wrap}>
      <h1 style={S.h1}>Sign in</h1>
      <p style={S.sub}>Enter your password to manage the cookbook.</p>
      <form onSubmit={handleSubmit}>
        <div style={S.field}>
          <label style={S.label}>Password</label>
          <input
            style={S.input}
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        {error && <p style={S.error}>{error}</p>}
        <button style={S.btn} type="submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
