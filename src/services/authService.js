import { apiRequest } from "./apiService";

export const loginAdmin = async (password) => {
  if (!password || typeof password !== "string") {
    throw new Error("Ingresá la contraseña de administrador.");
  }

  return apiRequest("login", {
    password,
  });
};

export const verifyAdminSession = async (token) => {
  if (!token) {
    return false;
  }

  try {
    const result = await apiRequest(
      "verify_session",
      {},
      token
    );

    return result.authenticated === true;
  } catch (error) {
    console.error("No se pudo validar la sesión:", error);
    return false;
  }
};