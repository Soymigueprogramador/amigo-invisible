import { apiRequest } from "./apiService";

export const getPrivateAccessStatus = async (sorteoId, adminToken) => {
  return apiRequest(
    "get_private_access_status",
    { sorteo_id: sorteoId },
    adminToken
  );
};

export const generatePrivateLinks = async (sorteoId, adminToken) => {
  return apiRequest(
    "generate_private_links",
    { sorteo_id: sorteoId },
    adminToken
  );
};

export const getPrivateResult = async (privateToken) => {
  return apiRequest("get_private_result", {
    private_token: privateToken,
  });
};