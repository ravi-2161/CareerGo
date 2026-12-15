import { getCurrentNormalizedUser } from "../supabase.js?v=20261214-12";
import { API_BASE_URL } from "../config.js?v=20261214-12";
import { authenticatedApiRequest, authenticatedFileUpload, normalizeUploadFile } from "./api-service.js?v=20261214-12";

function resolveApiUrl(pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  return `${API_BASE_URL || ""}${pathOrUrl}`;
}

export async function listPrivateFiles(user, { category = "all", limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (category && category !== "all") params.set("category", category);
  if (limit) params.set("limit", String(limit));
  const query = params.toString() ? `?${params.toString()}` : "";
  return authenticatedApiRequest(user, `/api/v1/files${query}`);
}

export async function uploadPrivateFile(user, {
  file,
  category = "learning-materials",
  title = "",
  description = "",
  relatedRoadmapId = "",
  relatedCourseId = "",
  onProgress
} = {}) {
  if (!file) {
    throw new Error("Select a file to upload.");
  }
  const normalized = await normalizeUploadFile(file);
  const formData = new FormData();
  formData.append("file", normalized, normalized.name || file.name || "document");
  formData.append("category", category);
  if (title) formData.append("title", title);
  if (description) formData.append("description", description);
  if (relatedRoadmapId) formData.append("related_roadmap_id", relatedRoadmapId);
  if (relatedCourseId) formData.append("related_course_id", relatedCourseId);

  return authenticatedFileUpload(user, "/api/v1/files/upload", formData, { onProgress });
}

export async function getPrivateFileDetails(user, fileId) {
  return authenticatedApiRequest(user, `/api/v1/files/${encodeURIComponent(fileId)}`, {
    bypassCache: true,
    cacheTtlMs: 0
  });
}

export async function getDocumentPreview(user, fileId, { isResume = false } = {}) {
  const activeUser = user || getCurrentNormalizedUser();
  if (!activeUser || !fileId) {
    throw new Error("Sign in to preview this private document.");
  }
  const path = isResume
    ? `/api/v1/resumes/${encodeURIComponent(fileId)}/preview`
    : `/api/v1/files/${encodeURIComponent(fileId)}/preview`;
  return authenticatedApiRequest(activeUser, path, {
    bypassCache: true,
    cacheTtlMs: 0
  });
}

async function resolveUserBearerToken(activeUser, forceRefresh = false) {
  if (typeof activeUser?.getAccessToken === "function") {
    return activeUser.getAccessToken(forceRefresh);
  }
  if (typeof activeUser?.getIdToken === "function") {
    return activeUser.getIdToken(forceRefresh);
  }
  throw new Error("Sign in to access this private document.");
}

function isSignedUrlNearExpiry(expiresAtIso, bufferMs = 10000) {
  if (!expiresAtIso) return false;
  const expiresMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(expiresMs)) return false;
  return Date.now() >= (expiresMs - bufferMs);
}

/**
 * Fetches binary bytes for a private document using its temporary signed URL.
 * Automatically requests a fresh signed URL if the link has expired (400/401/403
 * or near expiry), and falls back to the authenticated backend stream if needed.
 */
export async function fetchDocumentBytesWithRefresh(user, previewPayload, fileId, { isResume = false } = {}) {
  const activeUser = user || getCurrentNormalizedUser();
  const targetId = fileId || previewPayload?.file_id || previewPayload?.id;
  if (!activeUser || !targetId) {
    throw new Error("Sign in to preview this private document.");
  }

  let currentPayload = previewPayload;
  if (!currentPayload?.preview_url || isSignedUrlNearExpiry(currentPayload?.signed_url_expires_at)) {
    currentPayload = await getDocumentPreview(activeUser, targetId, { isResume });
  }

  const tryFetchSigned = async (signedUrl) => {
    if (!signedUrl) return { ok: false, expired: true, response: null };
    try {
      const response = await fetch(resolveApiUrl(signedUrl), {
        method: "GET",
        cache: "no-store"
      });
      if (response.ok) {
        return { ok: true, expired: false, response };
      }
      const expired = response.status === 400 || response.status === 401 || response.status === 403;
      return { ok: false, expired, response };
    } catch {
      return { ok: false, expired: false, response: null };
    }
  };

  let attempt = await tryFetchSigned(currentPayload.preview_url);
  if (attempt.ok && attempt.response) {
    return {
      arrayBuffer: await attempt.response.arrayBuffer(),
      payload: currentPayload
    };
  }

  // If the temporary signed URL expired, mint a fresh one and retry once
  if (attempt.expired) {
    currentPayload = await getDocumentPreview(activeUser, targetId, { isResume });
    attempt = await tryFetchSigned(currentPayload.preview_url);
    if (attempt.ok && attempt.response) {
      return {
        arrayBuffer: await attempt.response.arrayBuffer(),
        payload: currentPayload
      };
    }
  }

  // Fallback to authenticated inline stream through the CareerGo backend
  const streamPath = currentPayload?.stream_url || `/api/v1/files/${encodeURIComponent(targetId)}?inline=1`;
  let token = await resolveUserBearerToken(activeUser, false);
  let streamResponse = await fetch(resolveApiUrl(streamPath), {
    method: "GET",
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}` }
  });
  if (streamResponse.status === 401) {
    token = await resolveUserBearerToken(activeUser, true);
    streamResponse = await fetch(resolveApiUrl(streamPath), {
      method: "GET",
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` }
    });
  }
  if (!streamResponse.ok) {
    throw new Error("Could not load this private document for preview. Please try again or download it.");
  }
  return {
    arrayBuffer: await streamResponse.arrayBuffer(),
    payload: currentPayload
  };
}

export async function deletePrivateFile(user, fileId) {
  return authenticatedApiRequest(user, `/api/v1/files/${encodeURIComponent(fileId)}`, {
    method: "DELETE"
  });
}

export async function downloadPrivateFile(user, fileRecord) {
  const activeUser = user || getCurrentNormalizedUser();
  const fileId = fileRecord?.file_id || fileRecord?.id;
  if (!activeUser || !fileId) {
    throw new Error("Sign in to download this private file.");
  }

  // Request a short-lived temporary signed URL from the backend first
  const details = await getPrivateFileDetails(activeUser, fileId);
  if (details?.signed_url) {
    try {
      const signedResponse = await fetch(resolveApiUrl(details.signed_url), { cache: "no-store" });
      if (signedResponse.ok) {
        return signedResponse.blob();
      }
    } catch {
      // Fall through to authenticated stream
    }
  }

  // Fallback to authenticated binary download stream through the backend
  const token = await resolveUserBearerToken(activeUser, false);
  const streamResponse = await fetch(
    resolveApiUrl(`/api/v1/files/${encodeURIComponent(fileId)}?download=1`),
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!streamResponse.ok) {
    throw new Error("Could not download this private file.");
  }
  return streamResponse.blob();
}

export async function downloadPrivateResume(resume) {
  return downloadPrivateFile(getCurrentNormalizedUser(), resume);
}
