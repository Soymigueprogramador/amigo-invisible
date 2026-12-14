import { apiRequest } from "./apiService";

const normalizeParticipant = (participant) => ({
  id: participant.id,
  nombre: participant.nombre,
  telefono: participant.telefono,
  parejaId: participant.pareja_id ?? null,
});

export const getParticipants = async (sorteoId, token) => {
  if (!sorteoId || !token) {
    throw new Error("Faltan los datos del sorteo o la sesión.");
  }

  const result = await apiRequest(
    "get_participants",
    { sorteo_id: sorteoId },
    token
  );

  return (result.participants || []).map(normalizeParticipant);
};

export const nameAlreadyExists = async (
  nombre,
  sorteoId,
  token,
  excludeId = null
) => {
  const normalizedName = nombre.trim().toLocaleLowerCase("es");

  const participants = await getParticipants(sorteoId, token);

  return participants.some(
    (participant) =>
      participant.id !== excludeId &&
      participant.nombre.trim().toLocaleLowerCase("es") === normalizedName
  );
};

export const addParticipant = async (
  participant,
  sorteoId,
  token
) => {
  if (!sorteoId || !token) {
    throw new Error("Faltan los datos del sorteo o la sesión.");
  }

  const result = await apiRequest(
    "create_participant",
    {
      sorteo_id: sorteoId,
      nombre: participant.nombre.trim(),
      telefono: participant.telefono.trim(),
    },
    token
  );

  return result.success;
};

export const updateParticipant = async (
  id,
  updatedData,
  sorteoId,
  token
) => {
  if (!id || !sorteoId || !token) {
    throw new Error("Faltan los datos para actualizar el participante.");
  }

  const result = await apiRequest(
    "update_participant",
    {
      sorteo_id: sorteoId,
      participant_id: id,
      nombre: updatedData.nombre.trim(),
      telefono: updatedData.telefono.trim(),
    },
    token
  );

  return result.success;
};

export const deleteParticipant = async (
  id,
  sorteoId,
  token
) => {
  if (!id || !sorteoId || !token) {
    throw new Error("Faltan los datos para eliminar el participante.");
  }

  const result = await apiRequest(
    "delete_participant",
    {
      sorteo_id: sorteoId,
      participant_id: id,
    },
    token
  );

  return result.success;
};

export const setCouple = async (
  firstId,
  secondId,
  sorteoId,
  token
) => {
  if (!firstId || !secondId || !sorteoId || !token) {
    throw new Error("Faltan los datos para registrar la pareja.");
  }

  if (firstId === secondId) {
    throw new Error("Un participante no puede ser su propia pareja.");
  }

  const result = await apiRequest(
    "set_couple",
    {
      sorteo_id: sorteoId,
      first_id: firstId,
      second_id: secondId,
    },
    token
  );

  return result.success;
};