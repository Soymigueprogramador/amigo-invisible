const STORAGE_KEY = "amigo-invisible-participants";

export const getParticipants = () => {
  try {
    const storedParticipants = localStorage.getItem(STORAGE_KEY);

    if (!storedParticipants) return [];

    const participants = JSON.parse(storedParticipants);

    if (!Array.isArray(participants)) return [];

    const cleanedParticipants = participants.map(
      ({ email, ...participant }) => participant
    );

    const hasEmail = participants.some((participant) =>
      Object.prototype.hasOwnProperty.call(participant, "email")
    );

    if (hasEmail) {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(cleanedParticipants)
        );
      } catch (error) {
        console.error("Error al limpiar los correos guardados:", error);
      }
    }

    return cleanedParticipants;
  } catch (error) {
    console.error("Error al recuperar participantes:", error);
    return [];
  }
};

export const saveParticipants = (participants) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(participants));
    return true;
  } catch (error) {
    console.error("Error al guardar participantes:", error);
    return false;
  }
};

// Comprueba si el nombre ya pertenece a otro participante.
export const nameAlreadyExists = (nombre, excludeId = null) => {
  const normalizedName = nombre.trim().toLocaleLowerCase("es");

  return getParticipants().some(
    (participant) =>
      participant.id !== excludeId &&
      participant.nombre.trim().toLocaleLowerCase("es") === normalizedName
  );
};

export const addParticipant = (participant) => {
  const participants = getParticipants();

  const newParticipant = {
    id: crypto.randomUUID(),
    nombre: participant.nombre.trim(),
    telefono: participant.telefono.trim(),
    parejaId: null,
  };

  const updatedParticipants = [...participants, newParticipant];

  return saveParticipants(updatedParticipants);
};

export const updateParticipant = (id, updatedData) => {
  const participants = getParticipants();

  const updatedParticipants = participants.map((participant) =>
    participant.id === id
      ? { ...participant, ...updatedData }
      : participant
  );

  return saveParticipants(updatedParticipants);
};

export const deleteParticipant = (id) => {
  const participants = getParticipants();

  const updatedParticipants = participants
    .filter((participant) => participant.id !== id)
    .map((participant) =>
      participant.parejaId === id
        ? { ...participant, parejaId: null }
        : participant
    );

  return saveParticipants(updatedParticipants);
};

export const setCouple = (firstId, secondId) => {
  const participants = getParticipants();

  if (firstId === secondId) return false;

  const firstParticipant = participants.find((p) => p.id === firstId);
  const secondParticipant = participants.find((p) => p.id === secondId);

  if (!firstParticipant || !secondParticipant) return false;
  if (firstParticipant.parejaId || secondParticipant.parejaId) return false;

  const updatedParticipants = participants.map((participant) => {
    if (participant.id === firstId) {
      return { ...participant, parejaId: secondId };
    }

    if (participant.id === secondId) {
      return { ...participant, parejaId: firstId };
    }

    return participant;
  });

  return saveParticipants(updatedParticipants);
};