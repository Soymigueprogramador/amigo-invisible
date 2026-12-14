import { apiRequest } from "./apiService";

export const getRaffles = async (token) => {
  if (!token) {
    throw new Error("Se necesita una sesión de administrador.");
  }

  return apiRequest("get_raffles", {}, token);
};

export const createRaffle = async (raffleData, token) => {
  if (!token) {
    throw new Error("Se necesita una sesión de administrador.");
  }

  if (!raffleData.nombre?.trim()) {
    throw new Error("El nombre del sorteo es obligatorio.");
  }

  return apiRequest(
    "create_raffle",
    {
      nombre: raffleData.nombre.trim(),
      fecha_sorteo: raffleData.fecha_sorteo || null,
    },
    token
  );
};