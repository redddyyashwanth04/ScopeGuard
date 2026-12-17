const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export class ApiClientError extends Error {
  constructor(message, status = 0, code = "NETWORK_ERROR", fields) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function request(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiClientError(
      "We could not reach the server. Check your connection and try again."
    );
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // A proxy or host may return a non-JSON error page.
  }

  if (!response.ok) {
    throw new ApiClientError(
      payload?.error?.message || "The request could not be completed.",
      response.status,
      payload?.error?.code || "REQUEST_FAILED",
      payload?.error?.fields
    );
  }

  return payload?.data;
}

const body = (data) => ({ body: data });

export const api = {
  auth: {
    me: () => request("/auth/me"),
    login: (credentials) => request("/auth/login", { method: "POST", ...body(credentials) }),
    register: (details) => request("/auth/register", { method: "POST", ...body(details) }),
    logout: () => request("/auth/logout", { method: "POST" })
  },
  projects: {
    list: () => request("/projects"),
    get: (projectId) => request(`/projects/${projectId}`),
    create: (details) => request("/projects", { method: "POST", ...body(details) }),
    update: (projectId, details) =>
      request(`/projects/${projectId}`, { method: "PATCH", ...body(details) }),
    enableShare: (projectId) =>
      request(`/projects/${projectId}/share/enable`, { method: "POST" }),
    rotateShare: (projectId) =>
      request(`/projects/${projectId}/share/rotate`, { method: "POST" }),
    disableShare: (projectId) =>
      request(`/projects/${projectId}/share`, { method: "DELETE" }),
    archive: (projectId) =>
      request(`/projects/${projectId}/archive`, { method: "POST" })
  },
  changes: {
    create: (projectId, details) =>
      request(`/projects/${projectId}/changes`, { method: "POST", ...body(details) }),
    update: (projectId, changeId, details) =>
      request(`/projects/${projectId}/changes/${changeId}`, {
        method: "PATCH",
        ...body(details)
      }),
    withdraw: (projectId, changeId) =>
      request(`/projects/${projectId}/changes/${changeId}`, { method: "DELETE" })
  },
  portal: {
    get: (token) => request(`/portal/${encodeURIComponent(token)}`),
    decide: (token, changeId, decision) =>
      request(
        `/portal/${encodeURIComponent(token)}/changes/${encodeURIComponent(changeId)}/decision`,
        { method: "POST", ...body(decision) }
      )
  }
};
