const API_BASE = import.meta.env.VITE_API_URL || "";
export async function api(path, options = {}) {
  const token = localStorage.getItem("rt_token");
  const isForm = options.body instanceof FormData;
  const response = await fetch(`${API_BASE}/api${path}`, { ...options, headers: { ...(isForm ? {} : {"Content-Type":"application/json"}), ...(token ? {Authorization:`Bearer ${token}`} : {}), ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "The server could not complete the request.");
  return payload;
}
