import {
  API_BASE_URL,
  API_CONFIGURATION_ERROR
} from "../config.js?v=20261214-12";

const DEFAULT_GET_CACHE_TTL_MS = 60 * 1000;
const CATALOG_GET_CACHE_TTL_MS = 5 * 60 * 1000;

const getResponseCache = new Map();
const inFlightGetRequests = new Map();

function getCacheTtlForPath(path) {
  if (path.startsWith("/api/v1/roadmaps/catalog") || path.startsWith("/api/v1/courses")) {
    return CATALOG_GET_CACHE_TTL_MS;
  }
  return DEFAULT_GET_CACHE_TTL_MS;
}

function getInvalidationPrefixesForPath(path) {
  const basePath = String(path || "").split("?")[0];
  if (basePath.startsWith("/api/v1/profile/skills")) {
    return ["/api/v1/profile"];
  }
  if (basePath.startsWith("/api/v1/profile")) {
    return ["/api/v1/profile", "/api/v1/auth/me"];
  }
  if (basePath.startsWith("/api/v1/resumes") || basePath.startsWith("/api/v1/files")) {
    return ["/api/v1/resumes", "/api/v1/files"];
  }
  if (basePath.startsWith("/api/v1/interviews")) {
    return ["/api/v1/interviews"];
  }
  if (basePath.startsWith("/api/v1/roadmaps")) {
    return ["/api/v1/roadmaps", "/api/v1/my-learning"];
  }
  if (basePath.startsWith("/api/v1/courses")) {
    return ["/api/v1/courses", "/api/v1/my-learning"];
  }
  if (basePath.startsWith("/api/v1/job-descriptions")) {
    return ["/api/v1/job-descriptions"];
  }
  if (basePath.startsWith("/api/v1/career-recommendations")) {
    return ["/api/v1/career-recommendations"];
  }
  if (basePath.startsWith("/api/v1/account")) {
    return ["/api/v1/"];
  }
  return [basePath];
}

export function clearApiCache(uid = null) {
  if (!uid) {
    getResponseCache.clear();
    inFlightGetRequests.clear();
    return;
  }
  const prefix = `${uid}:`;
  for (const key of getResponseCache.keys()) {
    if (key.startsWith(prefix)) getResponseCache.delete(key);
  }
  for (const key of inFlightGetRequests.keys()) {
    if (key.startsWith(prefix)) inFlightGetRequests.delete(key);
  }
}

export function invalidateApiCacheForPath(uid, path) {
  if (!uid) return;
  const prefixes = getInvalidationPrefixesForPath(path);
  for (const key of getResponseCache.keys()) {
    if (!key.startsWith(`${uid}:`)) continue;
    const cachedPath = key.slice(uid.length + 1);
    if (prefixes.some((p) => cachedPath.startsWith(p))) {
      getResponseCache.delete(key);
    }
  }
}

async function resolveAccessToken(user, forceRefresh = false) {
  if (typeof user?.getAccessToken === "function") {
    return user.getAccessToken(forceRefresh);
  }
  if (typeof user?.getIdToken === "function") {
    return user.getIdToken(forceRefresh);
  }
  throw new Error("Sign in with your CareerGo Account before requesting this service.");
}

async function performAuthenticatedFetch(user, path, options, forceRefresh = false) {
  const token = await resolveAccessToken(user, forceRefresh);
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...options.headers,
        Authorization: `Bearer ${token}`
      }
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Could not reach the CareerGo backend. Check your internet connection and server availability."
      );
    }
    throw error;
  }

  // Retry once with a refreshed token on 401 before failing
  if (response.status === 401 && !forceRefresh) {
    try {
      return await performAuthenticatedFetch(user, path, options, true);
    } catch {
      // Fall through to standard error handling
    }
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const detail = errorBody.detail;
    const message = typeof detail === "string"
      ? detail
      : typeof detail?.message === "string"
        ? [detail.message, ...(Array.isArray(detail.reasons) ? detail.reasons : [])].join(" ")
        : `The API request failed with status ${response.status}.`;
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

export async function authenticatedApiRequest(user, path, options = {}) {
  if (!user) {
    throw new Error("Sign in before requesting this service.");
  }
  if (!API_BASE_URL) {
    throw new Error(API_CONFIGURATION_ERROR || "The CareerGo API origin is not configured.");
  }

  const {
    bypassCache = false,
    cacheTtlMs,
    ...fetchOptions
  } = options;
  const method = String(fetchOptions.method || "GET").toUpperCase();
  const uid = user.uid || user.id || "anon";
  const cacheKey = `${uid}:${path}`;

  // GET requests: reuse fresh TTL cache and deduplicate concurrent identical in-flight requests
  if (method === "GET") {
    if (!bypassCache) {
      const cached = getResponseCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.data;
      }
    }
    if (inFlightGetRequests.has(cacheKey)) {
      return inFlightGetRequests.get(cacheKey);
    }
    const requestPromise = performAuthenticatedFetch(user, path, fetchOptions, false)
      .then((data) => {
        const ttl = typeof cacheTtlMs === "number" ? cacheTtlMs : getCacheTtlForPath(path);
        if (ttl > 0) {
          getResponseCache.set(cacheKey, {
            data,
            expiresAt: Date.now() + ttl
          });
        }
        return data;
      })
      .finally(() => {
        inFlightGetRequests.delete(cacheKey);
      });
    inFlightGetRequests.set(cacheKey, requestPromise);
    return requestPromise;
  }

  // Mutations invalidate relevant cached GET endpoints automatically
  const result = await performAuthenticatedFetch(user, path, fetchOptions, false);
  invalidateApiCacheForPath(uid, path);
  return result;
}

export async function provisionAuthenticatedUser(user) {
  // Single roundtrip: provisions the account AND returns profile + skills bundle together
  return authenticatedApiRequest(user, "/api/v1/auth/provision?include_profile=1", {
    method: "POST"
  });
}

export function deleteAccountFromApi(user, confirmation = "DELETE") {
  return authenticatedApiRequest(user, "/api/v1/account", {
    method: "DELETE",
    body: JSON.stringify({ confirmation })
  });
}

export function deleteResumeFromApi(user, resumeId) {
  return authenticatedApiRequest(
    user,
    `/api/v1/resumes/${encodeURIComponent(resumeId)}`,
    { method: "DELETE" }
  );
}

const EXT_TO_CANONICAL_MIME = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};

export async function normalizeUploadFile(file) {
  if (!file) {
    throw new Error("Select a file to upload.");
  }
  const rawName = String(file.name || "resume").trim() || "resume";
  const dotIdx = rawName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? rawName.slice(dotIdx).toLowerCase() : "";
  const canonicalMime = EXT_TO_CANONICAL_MIME[ext] || String(file.type || "").split(";")[0].trim() || "application/octet-stream";

  // Materialize bytes from Android content:// / mobile document pickers so FormData never drops unreadable URIs or empty MIME types
  if (typeof file.arrayBuffer === "function") {
    try {
      const buffer = await file.arrayBuffer();
      if (!buffer || buffer.byteLength === 0) {
        throw new Error("The selected file is empty or could not be read from your device.");
      }
      if (typeof File === "function") {
        return new File([buffer], rawName, {
          type: canonicalMime,
          lastModified: file.lastModified || Date.now()
        });
      }
      const blob = new Blob([buffer], { type: canonicalMime });
      blob.name = rawName;
      return blob;
    } catch (error) {
      if (error?.message && error.message.includes("empty")) throw error;
      throw new Error("Could not read the selected file from your device. Please choose a local file from Downloads or Documents and try again.");
    }
  }
  return file;
}

async function performAuthenticatedXhrUpload(user, path, formData, { onProgress, forceRefresh = false } = {}) {
  const token = await resolveAccessToken(user, forceRefresh);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}${path}`, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    if (xhr.upload && typeof onProgress === "function") {
      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
          onProgress(pct);
        }
      });
    }

    xhr.addEventListener("load", async () => {
      if (xhr.status === 401 && !forceRefresh) {
        try {
          const retried = await performAuthenticatedXhrUpload(user, path, formData, { onProgress, forceRefresh: true });
          resolve(retried);
          return;
        } catch (retryErr) {
          reject(retryErr);
          return;
        }
      }
      let parsed = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        parsed = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(xhr.status === 204 ? null : parsed);
        return;
      }
      const detail = parsed.detail;
      const message = typeof detail === "string"
        ? detail
        : typeof detail?.message === "string"
          ? [detail.message, ...(Array.isArray(detail.reasons) ? detail.reasons : [])].join(" ")
          : `Upload failed with status ${xhr.status}.`;
      reject(new Error(message));
    });

    xhr.addEventListener("error", () => {
      reject(new Error("Could not reach the CareerGo server during upload. Check your internet connection and try again."));
    });
    xhr.addEventListener("abort", () => {
      reject(new Error("The file upload was cancelled."));
    });
    xhr.send(formData);
  });
}

export async function authenticatedFileUpload(user, path, formData, { onProgress } = {}) {
  if (!user) {
    throw new Error("Sign in before uploading files.");
  }
  if (!API_BASE_URL) {
    throw new Error(API_CONFIGURATION_ERROR || "The CareerGo API origin is not configured.");
  }
  const uid = user.uid || user.id || "anon";
  const result = typeof XMLHttpRequest === "function"
    ? await performAuthenticatedXhrUpload(user, path, formData, { onProgress, forceRefresh: false })
    : await performAuthenticatedFetch(user, path, { method: "POST", body: formData }, false);
  invalidateApiCacheForPath(uid, path);
  return result;
}

export async function uploadResumeToApi(user, file, { onProgress } = {}) {
  const normalized = await normalizeUploadFile(file);
  const formData = new FormData();
  formData.append("file", normalized, normalized.name || file?.name || "resume");
  return authenticatedFileUpload(user, "/api/v1/resumes", formData, { onProgress });
}
