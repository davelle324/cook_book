const BASE = "/api";

export async function getTags() {
  const res = await fetch(`${BASE}/tags`);
  if (!res.ok) throw new Error("Failed to load tags");
  return res.json();
}

export async function getRecipes(tag) {
  const url = tag ? `${BASE}/recipes?tag=${encodeURIComponent(tag)}` : `${BASE}/recipes`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load recipes");
  return res.json();
}

export async function getRecipe(id) {
  const res = await fetch(`${BASE}/recipes/${id}`);
  if (!res.ok) throw new Error("Recipe not found");
  return res.json();
}

export async function importVideo(url, title) {
  const res = await fetch(`${BASE}/recipes/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, title: title || undefined }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Import failed");
  }
  return res.json();
}

export async function createManualRecipe(formData) {
  const res = await fetch(`${BASE}/recipes/manual`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to save recipe");
  }
  return res.json();
}

export async function updateRecipe(id, formData) {
  const res = await fetch(`${BASE}/recipes/${id}`, {
    method: "PUT",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to update recipe");
  }
  return res.json();
}

export async function deleteRecipe(id) {
  const res = await fetch(`${BASE}/recipes/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete recipe");
}

export function mediaUrl(filename) {
  const base = (import.meta.env.VITE_MEDIA_BASE_URL || "").replace(/\/$/, "");
  return `${base}/${filename}`;
}
