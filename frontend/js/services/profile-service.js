import { authenticatedApiRequest } from "./api-service.js?v=20261214-12";

export async function getStudentProfile(user) {
  const response = await authenticatedApiRequest(user, "/api/v1/profile");
  return response?.profile || null;
}

export async function getProfileBundle(user) {
  return authenticatedApiRequest(user, "/api/v1/profile");
}

export async function saveStudentProfile(user, profile) {
  return authenticatedApiRequest(user, "/api/v1/profile", {
    method: "PUT",
    body: JSON.stringify(profile)
  });
}

export async function listUserSkills(user) {
  return authenticatedApiRequest(user, "/api/v1/profile/skills");
}

export async function createUserSkill(user, payload) {
  return authenticatedApiRequest(user, "/api/v1/profile/skills", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function updateUserSkill(user, skillId, payload) {
  return authenticatedApiRequest(
    user,
    `/api/v1/profile/skills/${encodeURIComponent(skillId)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload)
    }
  );
}

export async function deleteUserSkill(user, skillId) {
  return authenticatedApiRequest(
    user,
    `/api/v1/profile/skills/${encodeURIComponent(skillId)}`,
    {
      method: "DELETE"
    }
  );
}

export async function listOwnResumes(user) {
  const response = await authenticatedApiRequest(user, "/api/v1/resumes");
  return Array.isArray(response?.items) ? response.items : [];
}
