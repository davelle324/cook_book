import React, { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { getStats } from "../api";
import { useDark } from "../context/DarkModeContext";

const PALETTE = ["#c45c26", "#2e7d32", "#1565c0", "#6a1b9a", "#ad1457", "#00695c", "#e65100", "#4e342e"];
const SOURCE_COLORS = { instagram: "#9b2c6a", youtube: "#c0392b", manual: "#2e7d32" };
const SOURCE_LABELS = { instagram: "Instagram", youtube: "YouTube", manual: "Manual" };

const S = {
  heading: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em", marginBottom: "0.25rem", color: "var(--c-text)" },
  sub: { color: "var(--c-text-muted)", fontSize: "0.95rem", marginBottom: "2rem" },
  numGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem", marginBottom: "2.5rem" },
  card: { background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "16px", padding: "1.5rem", textAlign: "center" },
  num: { fontSize: "2.4rem", fontWeight: 800, color: "var(--c-accent)", lineHeight: 1 },
  cardLabel: { fontSize: "0.82rem", color: "var(--c-text-muted)", marginTop: "0.4rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" },
  section: { marginBottom: "2.5rem" },
  sectionTitle: { fontSize: "1.1rem", fontWeight: 700, color: "var(--c-text)", marginBottom: "1rem" },
  panel: { background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "16px", padding: "1.5rem" },
  chartGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem", marginBottom: "2.5rem" },
  row: { display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.65rem" },
  barLabel: { fontSize: "0.875rem", color: "var(--c-text)", minWidth: "130px", fontWeight: 500, flexShrink: 0 },
  barTrack: { flex: 1, background: "var(--c-border)", borderRadius: "999px", height: "9px", overflow: "hidden" },
  barFill: (pct, color) => ({ width: `${pct}%`, height: "100%", background: color || "var(--c-accent)", borderRadius: "999px", transition: "width 0.6s ease" }),
  barCount: { fontSize: "0.8rem", color: "var(--c-text-muted)", minWidth: "28px", textAlign: "right", fontWeight: 600 },
  empty: { color: "var(--c-text-faint)", fontSize: "0.875rem" },
};

function StatCard({ num, label }) {
  return (
    <div style={S.card}>
      <div style={S.num}>{num}</div>
      <div style={S.cardLabel}>{label}</div>
    </div>
  );
}

function BarList({ items, colors }) {
  if (!items || items.length === 0) return <p style={S.empty}>No data yet</p>;
  const max = items[0].count;
  return (
    <div>
      {items.map(({ value, count }, i) => (
        <div key={value} style={S.row}>
          <span style={S.barLabel}>{value}</span>
          <div style={S.barTrack}>
            <div style={S.barFill(max > 0 ? (count / max) * 100 : 0, colors?.[i % colors.length])} />
          </div>
          <span style={S.barCount}>{count}</span>
        </div>
      ))}
    </div>
  );
}

function CustomTooltip({ active, payload, isDark }) {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div style={{ background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "10px", padding: "0.6rem 1rem", fontSize: "0.875rem", color: "var(--c-text)" }}>
      <strong>{name}</strong>: {value} recipe{value !== 1 ? "s" : ""}
    </div>
  );
}

export default function Stats() {
  const { isDark } = useDark();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getStats().then(setStats).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: "var(--c-text-muted)" }}>Loading stats…</p>;
  if (error) return <p style={{ color: "#c0392b" }}>{error}</p>;

  const avgTime = stats.avg_time_minutes ? Math.round(stats.avg_time_minutes) : null;

  const sourceData = Object.entries(stats.source_breakdown || {})
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: SOURCE_LABELS[k] || k, value: v, key: k }));

  const cuisineData = (stats.top_cuisines || []).slice(0, 8).map(({ value, count }) => ({ name: value, count }));

  const axisColor = isDark ? "#6b6460" : "#a89c95";
  const gridColor = isDark ? "#3a3530" : "#e8e0d6";

  return (
    <div>
      <h1 style={S.heading}>Stats</h1>
      <p style={S.sub}>A snapshot of the cookbook collection.</p>

      {/* Summary cards */}
      <div style={S.numGrid}>
        <StatCard num={stats.total_recipes} label="Recipes" />
        <StatCard num={stats.total_cookbooks} label="Cookbooks" />
        <StatCard num={stats.total_media} label="Photos & Videos" />
        {avgTime && <StatCard num={`${avgTime}m`} label="Avg Cook Time" />}
      </div>

      {/* Charts row */}
      <div style={S.chartGrid}>
        {/* Source pie chart */}
        {sourceData.length > 0 && (
          <div style={S.panel}>
            <div style={S.sectionTitle}>Recipes by Source</div>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={sourceData} cx="50%" cy="50%" innerRadius={60} outerRadius={95}
                  paddingAngle={3} dataKey="value" nameKey="name">
                  {sourceData.map((entry) => (
                    <Cell key={entry.key} fill={SOURCE_COLORS[entry.key] || PALETTE[0]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend iconType="circle" iconSize={10}
                  formatter={(v) => <span style={{ color: "var(--c-text)", fontSize: "0.82rem" }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Cuisine bar chart */}
        {cuisineData.length > 0 && (
          <div style={S.panel}>
            <div style={S.sectionTitle}>Top Cuisines</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={cuisineData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: "var(--c-text)", fontSize: 12 }} axisLine={false} tickLine={false} width={100} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} cursor={{ fill: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {cuisineData.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Tags */}
      {stats.top_tags?.length > 0 && (
        <div style={S.section}>
          <div style={S.sectionTitle}>Top Tags</div>
          <div style={S.panel}>
            <BarList items={stats.top_tags} colors={PALETTE} />
          </div>
        </div>
      )}

      {/* Inspired By */}
      {stats.top_inspired_from?.length > 0 && (
        <div style={S.section}>
          <div style={S.sectionTitle}>Inspired By</div>
          <div style={S.panel}>
            <BarList items={stats.top_inspired_from} colors={PALETTE} />
          </div>
        </div>
      )}
    </div>
  );
}
