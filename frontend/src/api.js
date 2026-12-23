const BASE = "/api";

export function getToken() {
  return localStorage.getItem("cookbook_token");
}

export function setToken(token) {
  localStorage.setItem("cookbook_token", token);
}

export function clearToken() {
  localStorage.removeItem("cookbook_token");
}

export function isLoggedIn() {
  return Boolean(getToken());
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleAuth(res) {
  if (res.status === 401) {
    clearToken();
    window.location.href = "/login";
    throw new Error("Session expired");
  }
  return res;
}

export async function login(password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error("Wrong password");
  const data = await res.json();
  setToken(data.token);
}

export async function getTags() {
  const res = await fetch(`${BASE}/tags`);
  if (!res.ok) throw new Error("Failed to load tags");
  return res.json();
}

export async function getInspiredFrom() {
  const res = await fetch(`${BASE}/inspired-from`);
  if (!res.ok) throw new Error("Failed to load inspired-from values");
  return res.json();
}

export async function getCuisines() {
  const res = await fetch(`${BASE}/cuisines`);
  if (!res.ok) throw new Error("Failed to load cuisines");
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
  const res = await handleAuth(await fetch(`${BASE}/recipes/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ url, title: title || undefined }),
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Import failed");
  }
  return res.json();
}

export async function createManualRecipe(formData) {
  const res = await handleAuth(await fetch(`${BASE}/recipes/manual`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to save recipe");
  }
  return res.json();
}

export async function updateRecipe(id, formData) {
  const res = await handleAuth(await fetch(`${BASE}/recipes/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: formData,
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to update recipe");
  }
  return res.json();
}

export async function bulkUpdateRecipes(payload) {
  const res = await handleAuth(await fetch(`${BASE}/recipes/bulk-update`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(payload),
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Bulk update failed");
  }
  return res.json();
}

export async function deleteMedia(id) {
  const res = await handleAuth(await fetch(`${BASE}/media/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to delete media");
}

export async function setPrimaryMedia(id) {
  const res = await handleAuth(await fetch(`${BASE}/media/${id}/set-primary`, {
    method: "POST",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to set primary media");
  return res.json();
}

export async function deleteRecipe(id) {
  const res = await handleAuth(await fetch(`${BASE}/recipes/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to delete recipe");
}

export async function suggestRecipe(formData) {
  const res = await fetch(`${BASE}/recipes/suggest`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to submit suggestion");
  }
  return res.json();
}

export async function suggestImport(url, title, suggestedBy) {
  const res = await fetch(`${BASE}/recipes/suggest/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, title: title || undefined, suggested_by: suggestedBy || undefined }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to submit suggestion");
  }
  return res.json();
}

export async function getPendingRecipes() {
  const res = await handleAuth(await fetch(`${BASE}/recipes/pending`, {
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to load pending recipes");
  return res.json();
}

export async function toggleFavorite(id) {
  const res = await handleAuth(await fetch(`${BASE}/recipes/${id}/favorite`, {
    method: "POST",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to toggle favorite");
  return res.json();
}

export async function approveRecipe(id) {
  const res = await handleAuth(await fetch(`${BASE}/recipes/${id}/approve`, {
    method: "POST",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to approve recipe");
  return res.json();
}

export async function getCookbooks() {
  const res = await fetch(`${BASE}/cookbooks`);
  if (!res.ok) throw new Error("Failed to load cookbooks");
  return res.json();
}

export async function getCookbook(id) {
  const res = await fetch(`${BASE}/cookbooks/${id}`);
  if (!res.ok) throw new Error("Cookbook not found");
  return res.json();
}

export async function createCookbook(name, description) {
  const res = await handleAuth(await fetch(`${BASE}/cookbooks`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ name, description }),
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to create cookbook");
  }
  return res.json();
}

export async function updateCookbook(id, name, description) {
  const res = await handleAuth(await fetch(`${BASE}/cookbooks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ name, description }),
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to update cookbook");
  }
  return res.json();
}

export async function deleteCookbook(id) {
  const res = await handleAuth(await fetch(`${BASE}/cookbooks/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to delete cookbook");
}

export async function previewUrl(url) {
  const res = await fetch(`${BASE}/preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to fetch URL");
  }
  return res.json();
}

export async function getPendingCount() {
  const res = await fetch(`${BASE}/recipes/pending/count`, {
    headers: authHeaders(),
  });
  if (!res.ok) return 0;
  const data = await res.json();
  return data.count;
}

export async function getSetting(key) {
  const res = await fetch(`${BASE}/settings/${key}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.value ?? null;
}

export async function updateSetting(key, value) {
  const res = await handleAuth(await fetch(`${BASE}/settings/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ value }),
  }));
  if (!res.ok) throw new Error("Failed to save setting");
  return res.json();
}

export function mediaUrl(filename) {
  const base = (import.meta.env.VITE_MEDIA_BASE_URL || "").replace(/\/$/, "");
  return `${base}/${filename}`;
}

export async function getStats() {
  const res = await fetch(`${BASE}/stats`);
  if (!res.ok) throw new Error("Failed to load stats");
  return res.json();
}

export function exportRecipesUrl() {
  const token = getToken();
  return token ? `${BASE}/export?token=${encodeURIComponent(token)}` : `${BASE}/export`;
}

export async function getAdminValues() {
  const res = await handleAuth(await fetch(`${BASE}/admin/values`, {
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to load values");
  return res.json();
}

export async function renameValue(field, oldValue, newValue) {
  const res = await handleAuth(await fetch(`${BASE}/admin/rename-value`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ field, old_value: oldValue, new_value: newValue }),
  }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Rename failed");
  }
  return res.json();
}

export async function getOrphanedMedia() {
  const res = await handleAuth(await fetch(`${BASE}/admin/orphaned-media`, {
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to scan orphaned media");
  return res.json();
}

export async function deleteOrphanedMedia() {
  const res = await handleAuth(await fetch(`${BASE}/admin/orphaned-media`, {
    method: "DELETE",
    headers: authHeaders(),
  }));
  if (!res.ok) throw new Error("Failed to delete orphaned media");
  return res.json();
}
