import { apiRequest } from "./apiService";

const randomIndex = (max) => {
  if (!Number.isInteger(max) || max <= 0) {
    throw new Error("Límite aleatorio inválido.");
  }

  const range = 2 ** 32;
  const limit = Math.floor(range / max) * max;
  const values = new Uint32Array(1);

  let value;

  do {
    crypto.getRandomValues(values);
    value = values[0];
  } while (value >= limit);

  return value % max;
};

const shuffle = (array) => {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};

const validateParticipants = (participants) => {
  if (!Array.isArray(participants)) {
    return "La lista de participantes no es válida.";
  }

  if (participants.length < 2) {
    return "Necesitás al menos dos participantes para realizar el sorteo.";
  }

  const ids = new Set();

  for (const participant of participants) {
    if (!participant.id || typeof participant.id !== "string") {
      return "Existe un participante con un identificador inválido.";
    }

    if (ids.has(participant.id)) {
      return "Existen participantes con identificadores duplicados.";
    }

    ids.add(participant.id);
  }

  for (const participant of participants) {
    if (!participant.parejaId) continue;

    if (participant.parejaId === participant.id) {
      return "Un participante no puede ser su propia pareja.";
    }

    const partner = participants.find(
      (item) => item.id === participant.parejaId
    );

    if (!partner || partner.parejaId !== participant.id) {
      return "Existe una relación de pareja inválida.";
    }
  }

  return null;
};

const canAssign = (giver, recipient) => {
  if (giver.id === recipient.id) return false;

  if (giver.parejaId === recipient.id) return false;

  return true;
};

const findAssignments = (participants) => {
  const assignments = new Map();

  const availableRecipients = new Set(
    participants.map((participant) => participant.id)
  );

  const search = () => {
    if (assignments.size === participants.length) {
      return true;
    }

    let selectedGiver = null;
    let selectedCandidates = null;

    for (const giver of participants) {
      if (assignments.has(giver.id)) continue;

      const candidates = shuffle(
        participants.filter(
          (recipient) =>
            availableRecipients.has(recipient.id) &&
            canAssign(giver, recipient)
        )
      );

      if (
        selectedCandidates === null ||
        candidates.length < selectedCandidates.length
      ) {
        selectedGiver = giver;
        selectedCandidates = candidates;
      }

      if (candidates.length === 0) {
        return false;
      }
    }

    for (const recipient of selectedCandidates) {
      assignments.set(selectedGiver.id, recipient.id);
      availableRecipients.delete(recipient.id);

      if (search()) {
        return true;
      }

      assignments.delete(selectedGiver.id);
      availableRecipients.add(recipient.id);
    }

    return false;
  };

  if (!search()) {
    return null;
  }

  return participants.map((participant) => ({
    giverId: participant.id,
    recipientId: assignments.get(participant.id),
  }));
};

const validateDraw = (participants, assignments) => {
  if (!Array.isArray(participants)) return false;

  if (!Array.isArray(assignments)) return false;

  if (assignments.length !== participants.length) return false;

  const participantIds = new Set(
    participants.map((participant) => participant.id)
  );

  const givers = new Set();
  const recipients = new Set();

  for (const assignment of assignments) {
    const giver = participants.find(
      (participant) => participant.id === assignment.giverId
    );

    const recipient = participants.find(
      (participant) => participant.id === assignment.recipientId
    );

    if (!giver || !recipient) return false;

    if (!canAssign(giver, recipient)) return false;

    if (givers.has(assignment.giverId)) return false;

    if (recipients.has(assignment.recipientId)) return false;

    givers.add(assignment.giverId);
    recipients.add(assignment.recipientId);
  }

  return (
    givers.size === participantIds.size &&
    recipients.size === participantIds.size
  );
};

export const generateDraw = (participants) => {
  try {
    const validationError = validateParticipants(participants);

    if (validationError) {
      return {
        success: false,
        assignments: [],
        error: validationError,
      };
    }

    const assignments = findAssignments(participants);

    if (!assignments) {
      return {
        success: false,
        assignments: [],
        error:
          "No existe una combinación válida con las restricciones actuales.",
      };
    }

    if (!validateDraw(participants, assignments)) {
      return {
        success: false,
        assignments: [],
        error: "El resultado del sorteo no superó las validaciones.",
      };
    }

    return {
      success: true,
      assignments,
      error: null,
    };
  } catch (error) {
    console.error("Error al realizar el sorteo:", error);

    return {
      success: false,
      assignments: [],
      error: "Ocurrió un error inesperado al realizar el sorteo.",
    };
  }
};

export const saveDraw = async (
  participants,
  assignments,
  sorteoId,
  token
) => {
  if (!sorteoId || !token) {
    throw new Error("Faltan los datos del sorteo o la sesión.");
  }

  if (!validateDraw(participants, assignments)) {
    throw new Error("El resultado del sorteo no es válido.");
  }

  const mappedAssignments = assignments.map((assignment) => ({
    participante_id: assignment.giverId,
    destinatario_id: assignment.recipientId,
  }));

  const result = await apiRequest(
    "save_draw",
    {
      sorteo_id: sorteoId,
      assignments: mappedAssignments,
    },
    token
  );

  return result.success;
};

export const getSavedDraw = async (participants, sorteoId, token) => {
  if (!sorteoId || !token) {
    throw new Error("Faltan los datos del sorteo o la sesión.");
  }

  const result = await apiRequest(
    "get_draw",
    {
      sorteo_id: sorteoId,
    },
    token
  );

  if (!result.assignments || result.assignments.length === 0) {
    return null;
  }

  const assignments = result.assignments.map((assignment) => ({
    giverId: assignment.participante_id,
    recipientId: assignment.destinatario_id,
  }));

  if (!validateDraw(participants, assignments)) {
    throw new Error(
      "El resultado guardado no coincide con los participantes actuales."
    );
  }

  return {
    assignments,
    createdAt: result.assignments[0].creado_en || null,
  };
};