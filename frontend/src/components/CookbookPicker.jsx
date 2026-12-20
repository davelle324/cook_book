import React, { useEffect, useState } from "react";
import { getCookbooks } from "../api";

const selectStyle = {
  padding: "0.65rem 1rem",
  border: "1.5px solid var(--c-border)",
  borderRadius: "10px",
  fontSize: "0.95rem",
  background: "var(--c-input-bg)",
  color: "var(--c-text)",
  cursor: "pointer",
};

export default function CookbookPicker({ value, onChange }) {
  const [cookbooks, setCookbooks] = useState([]);

  useEffect(() => {
    getCookbooks().then(setCookbooks).catch(() => {});
  }, []);

  return (
    <select style={selectStyle} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">— No cookbook —</option>
      {cookbooks.map((cb) => (
        <option key={cb.id} value={String(cb.id)}>{cb.name}</option>
      ))}
    </select>
  );
}
