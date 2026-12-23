import React, { useEffect, useState } from "react";
import { getCookbooks } from "../api";
import { useDark } from "../context/DarkModeContext";

export default function CookbookPicker({ value, onChange }) {
  const { isDark } = useDark();
  const [cookbooks, setCookbooks] = useState([]);

  useEffect(() => {
    getCookbooks().then(setCookbooks).catch(() => {});
  }, []);

  const selectedIds = value
    ? value.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  function toggle(id) {
    const str = String(id);
    if (selectedIds.includes(str)) {
      onChange(selectedIds.filter((x) => x !== str).join(","));
    } else {
      onChange([...selectedIds, str].join(","));
    }
  }

  const chipBase = {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.25rem",
    padding: "0.3rem 0.75rem",
    borderRadius: "999px",
    fontSize: "0.85rem",
    cursor: "pointer",
    border: "1.5px solid var(--c-border)",
    transition: "all 0.15s",
  };

  const chipActive = {
    background: isDark ? "#3a2010" : "#fbe9d8",
    color: "var(--c-accent)",
    borderColor: "var(--c-accent)",
  };

  const chipInactive = {
    background: "var(--c-surface-alt)",
    color: "var(--c-text-secondary)",
    borderColor: "var(--c-border)",
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      {cookbooks.map((cb) => {
        const active = selectedIds.includes(String(cb.id));
        return (
          <button
            key={cb.id}
            type="button"
            onClick={() => toggle(cb.id)}
            style={{ ...chipBase, ...(active ? chipActive : chipInactive) }}
          >
            {active && <span style={{ fontSize: "0.75rem" }}>✓</span>}
            {cb.name}
          </button>
        );
      })}
      {cookbooks.length === 0 && (
        <span style={{ color: "var(--c-text-muted)", fontSize: "0.9rem" }}>
          No cookbooks yet
        </span>
      )}
    </div>
  );
}
