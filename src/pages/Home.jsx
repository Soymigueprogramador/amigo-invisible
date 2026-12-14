import { useEffect, useState } from "react";
import { Gift, Users, Shuffle, CheckCircle, ArrowLeft } from "lucide-react";

import ParticipantForm from "../components/ParticipantForm";
import ParticipantList from "../components/ParticipantList";
import ParticipantCard from "../components/ParticipantCard";
import CoupleSelector from "../components/CoupleSelector";

import {
  getParticipants,
  addParticipant,
  updateParticipant,
  deleteParticipant,
  setCouple,
  nameAlreadyExists,
} from "../services/participantService";

import {
  generateDraw,
  saveDraw,
  getSavedDraw,
} from "../services/drawService";

function Home({ raffle, token, onBack, onRaffleUpdated }) {
  const [participants, setParticipants] = useState([]);
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [drawResult, setDrawResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState(false);
  const [drawLoading, setDrawLoading] = useState(false);

  const drawCompleted = raffle?.estado === "realizado";
  const raffleClosed = raffle?.estado === "cerrado";
  const participantsLocked = drawCompleted || raffleClosed;

  useEffect(() => {
    let active = true;

    const loadRaffleData = async () => {
      try {
        setLoading(true);
        setMessage("");
        setDrawResult(null);
        setParticipants([]);

        const currentParticipants = await getParticipants(raffle.id, token);

        if (!active) return;

        setParticipants(currentParticipants);

        const savedDraw = await getSavedDraw(
          currentParticipants,
          raffle.id,
          token
        );

        if (!active) return;

        if (savedDraw) {
          setDrawResult(savedDraw.assignments);
        }
      } catch (error) {
        if (!active) return;

        setMessage(
          error.message || "No se pudieron cargar los datos del sorteo."
        );
        setMessageType("error");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    if (raffle?.id && token) {
      loadRaffleData();
    }

    return () => {
      active = false;
    };
  }, [raffle?.id, token]);

  const showMessage = (text, type = "error") => {
    setMessage(text);
    setMessageType(type);
  };

  const refreshParticipants = async () => {
    const updatedParticipants = await getParticipants(raffle.id, token);

    setParticipants(updatedParticipants);

    return updatedParticipants;
  };

  const handleAddParticipant = async (participant) => {
    if (participantsLocked || operationLoading) return false;

    try {
      setOperationLoading(true);

      const exists = await nameAlreadyExists(
        participant.nombre,
        raffle.id,
        token
      );

      if (exists) {
        showMessage("Ya existe un participante con ese nombre.");
        return false;
      }

      await addParticipant(participant, raffle.id, token);

      await refreshParticipants();

      showMessage("Participante agregado correctamente.", "success");

      return true;
    } catch (error) {
      showMessage(error.message || "No se pudo guardar el participante.");
      return false;
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateParticipant = async (participant) => {
    if (participantsLocked || operationLoading) return;

    const nameRegex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/;
    const phoneRegex = /^[0-9]+$/;

    if (!nameRegex.test(participant.nombre.trim())) {
      showMessage("El nombre solamente puede contener letras.");
      return;
    }

    if (!phoneRegex.test(participant.telefono.trim())) {
      showMessage("El teléfono solamente puede contener números.");
      return;
    }

    try {
      setOperationLoading(true);

      const exists = await nameAlreadyExists(
        participant.nombre,
        raffle.id,
        token,
        participant.id
      );

      if (exists) {
        showMessage("Ya existe otro participante con ese nombre.");
        return;
      }

      await updateParticipant(
        participant.id,
        {
          nombre: participant.nombre.trim(),
          telefono: participant.telefono.trim(),
        },
        raffle.id,
        token
      );

      await refreshParticipants();

      setEditingParticipant(null);

      showMessage("Participante actualizado correctamente.", "success");
    } catch (error) {
      showMessage(error.message || "No se pudieron guardar los cambios.");
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteParticipant = async (id) => {
    if (participantsLocked || operationLoading) return;

    const confirmed = window.confirm(
      "¿Estás seguro de que querés eliminar este participante?"
    );

    if (!confirmed) return;

    try {
      setOperationLoading(true);

      await deleteParticipant(id, raffle.id, token);

      await refreshParticipants();

      if (editingParticipant?.id === id) {
        setEditingParticipant(null);
      }

      showMessage("Participante eliminado correctamente.", "success");
    } catch (error) {
      showMessage(error.message || "No se pudo eliminar el participante.");
    } finally {
      setOperationLoading(false);
    }
  };

  const handleSetCouple = async (firstId, secondId) => {
    if (participantsLocked || operationLoading) return false;

    try {
      setOperationLoading(true);

      await setCouple(firstId, secondId, raffle.id, token);

      await refreshParticipants();

      showMessage("Pareja registrada correctamente.", "success");

      return true;
    } catch (error) {
      showMessage(error.message || "No se pudo registrar la pareja.");
      return false;
    } finally {
      setOperationLoading(false);
    }
  };

  const handleEditParticipant = (participant) => {
    if (participantsLocked || operationLoading) return;

    setEditingParticipant({ ...participant });
    setMessage("");
  };

  const handleCancelEdit = () => {
    setEditingParticipant(null);
  };

  const handleSubmitEdit = async (event) => {
    event.preventDefault();

    if (!editingParticipant) return;

    await handleUpdateParticipant(editingParticipant);
  };

  const handleGenerateDraw = async () => {
    if (
      drawCompleted ||
      raffleClosed ||
      drawResult ||
      drawLoading ||
      loading ||
      operationLoading
    ) {
      return;
    }

    const confirmed = window.confirm(
      "¿Estás seguro de que querés realizar el sorteo? Se generarán las asignaciones definitivas de todos los participantes."
    );

    if (!confirmed) return;

    try {
      setDrawLoading(true);
      setMessage("");

      const result = generateDraw(participants);

      if (!result.success) {
        showMessage(result.error);
        return;
      }

      const saved = await saveDraw(
        participants,
        result.assignments,
        raffle.id,
        token
      );

      if (!saved) {
        throw new Error("No se pudo confirmar el guardado del sorteo.");
      }

      const updatedRaffle = {
        ...raffle,
        estado: "realizado",
      };

      onRaffleUpdated(updatedRaffle);

      setDrawResult(result.assignments);

      showMessage("¡Sorteo guardado correctamente!", "success");
    } catch (error) {
      showMessage(
        error.message || "No se pudo guardar el resultado del sorteo."
      );
    } finally {
      setDrawLoading(false);
    }
  };

  const getPartnerName = (participant) => {
    if (!participant.parejaId) return null;

    const partner = participants.find(
      (item) => item.id === participant.parejaId
    );

    return partner ? partner.nombre : null;
  };

  const coupleCount =
    participants.filter((participant) => participant.parejaId).length / 2;

  if (loading) {
    return (
      <main className="home-container">
        <p>Cargando participantes y resultados...</p>
      </main>
    );
  }

  return (
    <main className="home-container">
      <header className="home-header">
        <div className="logo-container">
          <Gift size={32} />

          <div>
            <h1>Amigo Invisible</h1>
            <p>{raffle.nombre}</p>
          </div>
        </div>

        <div className="header-counter">
          <Users size={20} />
          <span>
            {participants.length}{" "}
            {participants.length === 1 ? "participante" : "participantes"}
          </span>
        </div>
      </header>

      <section className="raffle-navigation">
        <button
          type="button"
          className="btn-cancel"
          onClick={onBack}
          disabled={operationLoading || drawLoading}
        >
          <ArrowLeft size={18} />
          Volver a Mis sorteos
        </button>

        <div>
          <strong>Estado:</strong>{" "}
          {raffle.estado === "realizado"
            ? "Realizado"
            : raffle.estado === "cerrado"
              ? "Cerrado"
              : "Borrador"}
        </div>
      </section>

      {message && (
        <div className={`status-message ${messageType}`} role="status">
          {message}

          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      {participantsLocked && (
        <div className="status-message error" role="status">
          Este sorteo ya fue realizado o cerrado. No se pueden modificar sus
          participantes ni sus parejas.
        </div>
      )}

      <section className="home-content">
        <div className="home-sidebar">
          {editingParticipant ? (
            <form className="participant-form" onSubmit={handleSubmitEdit}>
              <h2>Editar participante</h2>

              <div className="form-group">
                <label htmlFor="editNombre">Nombre completo</label>

                <input
                  id="editNombre"
                  type="text"
                  value={editingParticipant.nombre}
                  onChange={(event) =>
                    setEditingParticipant({
                      ...editingParticipant,
                      nombre: event.target.value.replace(
                        /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]/g,
                        ""
                      ),
                    })
                  }
                  disabled={operationLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="editTelefono">Teléfono</label>

                <input
                  id="editTelefono"
                  type="tel"
                  value={editingParticipant.telefono}
                  onChange={(event) =>
                    setEditingParticipant({
                      ...editingParticipant,
                      telefono: event.target.value.replace(/\D/g, ""),
                    })
                  }
                  inputMode="numeric"
                  disabled={operationLoading}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn-add-participant"
                disabled={operationLoading}
              >
                {operationLoading ? "Guardando..." : "Guardar cambios"}
              </button>

              <button
                type="button"
                className="btn-cancel"
                onClick={handleCancelEdit}
                disabled={operationLoading}
              >
                Cancelar
              </button>
            </form>
          ) : (
            <ParticipantForm
              onAddParticipant={handleAddParticipant}
              disabled={participantsLocked || operationLoading}
            />
          )}

          <CoupleSelector
            participants={participants}
            onSetCouple={handleSetCouple}
            disabled={participantsLocked || operationLoading}
          />
        </div>

        <div className="home-main">
          <ParticipantList
            participants={participants}
            onEditParticipant={handleEditParticipant}
            onDeleteParticipant={handleDeleteParticipant}
            disabled={participantsLocked || operationLoading}
          />

          {participants.length > 0 && (
            <section className="participants-detail">
              <h2>Detalle de participantes</h2>

              <div className="participants-container">
                {participants.map((participant) => (
                  <ParticipantCard
                    key={participant.id}
                    participant={participant}
                    partnerName={getPartnerName(participant)}
                    onEdit={handleEditParticipant}
                    onDelete={handleDeleteParticipant}
                    disabled={participantsLocked || operationLoading}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      <section className="draw-section">
        <div className="draw-header">
          <Gift size={26} />

          <div>
            <h2>Sorteo de Amigo Invisible</h2>
            <p>Prepará las asignaciones para todos los participantes.</p>
          </div>
        </div>

        <div className="draw-summary">
          <div>
            <Users size={20} />
            <span>
              {participants.length}{" "}
              {participants.length === 1 ? "participante" : "participantes"}
            </span>
          </div>

          <div>
            <Gift size={20} />
            <span>
              {coupleCount}{" "}
              {coupleCount === 1 ? "pareja registrada" : "parejas registradas"}
            </span>
          </div>
        </div>

        {!drawCompleted && !raffleClosed && (
          <button
            type="button"
            className="btn-draw"
            onClick={handleGenerateDraw}
            disabled={
              participants.length < 2 ||
              drawLoading ||
              operationLoading ||
              Boolean(drawResult)
            }
          >
            <Shuffle size={20} />
            {drawLoading ? "Guardando sorteo..." : "Realizar sorteo"}
          </button>
        )}

        {raffleClosed && (
          <p className="form-hint">
            Este sorteo está cerrado y no permite generar nuevos resultados.
          </p>
        )}

        {drawCompleted && (
          <p className="form-hint">
            Este sorteo ya fue realizado. Las asignaciones son definitivas y no
            se pueden modificar.
          </p>
        )}

        {participants.length < 2 && !drawCompleted && (
          <p className="form-hint">
            Necesitás al menos dos participantes para realizar el sorteo.
          </p>
        )}

        {drawResult && (
          <div className="draw-success" role="status">
            <CheckCircle size={22} />

            <div>
              <h3>¡Sorteo realizado correctamente!</h3>
              <p>
                Se guardaron {drawResult.length} asignaciones válidas. Los
                resultados todavía no son públicos.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default Home;