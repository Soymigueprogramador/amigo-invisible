import { useEffect, useState } from "react";
import { Gift, Users, Shuffle, CheckCircle } from "lucide-react";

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
  clearSavedDraw,
} from "../services/drawService";

function Home() {
  const [participants, setParticipants] = useState([]);
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [drawResult, setDrawResult] = useState(null);

  useEffect(() => {
    const currentParticipants = getParticipants();

    setParticipants(currentParticipants);

    const savedDraw = getSavedDraw(currentParticipants);

    if (savedDraw) {
      setDrawResult(savedDraw.assignments);
    }
  }, []);

  const refreshParticipants = () => {
    setParticipants(getParticipants());
  };

  const invalidateDraw = () => {
    setDrawResult(null);
    clearSavedDraw();
  };

  const handleAddParticipant = (participant) => {
    if (nameAlreadyExists(participant.nombre)) {
      setMessage("Ya existe un participante con ese nombre.");
      setMessageType("error");
      return false;
    }

    const success = addParticipant(participant);

    if (!success) {
      setMessage("No se pudo guardar el participante.");
      setMessageType("error");
      return false;
    }

    refreshParticipants();
    invalidateDraw();

    setMessage("Participante agregado correctamente.");
    setMessageType("success");

    return true;
  };

  const handleUpdateParticipant = (participant) => {
    const nameRegex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/;
    const phoneRegex = /^[0-9]+$/;

    if (!nameRegex.test(participant.nombre.trim())) {
      setMessage("El nombre solamente puede contener letras.");
      setMessageType("error");
      return;
    }

    if (!phoneRegex.test(participant.telefono.trim())) {
      setMessage("El teléfono solamente puede contener números.");
      setMessageType("error");
      return;
    }

    if (nameAlreadyExists(participant.nombre, participant.id)) {
      setMessage("Ya existe otro participante con ese nombre.");
      setMessageType("error");
      return;
    }

    const success = updateParticipant(participant.id, {
      nombre: participant.nombre.trim(),
      telefono: participant.telefono.trim(),
    });

    if (success) {
      refreshParticipants();
      invalidateDraw();

      setEditingParticipant(null);
      setMessage("Participante actualizado correctamente.");
      setMessageType("success");
    } else {
      setMessage("No se pudieron guardar los cambios.");
      setMessageType("error");
    }
  };

  const handleDeleteParticipant = (id) => {
    const confirmed = window.confirm(
      "¿Estás seguro de que querés eliminar este participante?",
    );

    if (!confirmed) return;

    const success = deleteParticipant(id);

    if (success) {
      refreshParticipants();
      invalidateDraw();

      setMessage("Participante eliminado correctamente.");
      setMessageType("success");
    } else {
      setMessage("No se pudo eliminar el participante.");
      setMessageType("error");
    }
  };

  const handleSetCouple = (firstId, secondId) => {
    const success = setCouple(firstId, secondId);

    if (success) {
      refreshParticipants();
      invalidateDraw();

      setMessage("Pareja registrada correctamente.");
      setMessageType("success");
    } else {
      setMessage("No se pudo registrar la pareja.");
      setMessageType("error");
    }
  };

  const handleEditParticipant = (participant) => {
    setEditingParticipant({ ...participant });
    setMessage("");
  };

  const handleCancelEdit = () => {
    setEditingParticipant(null);
  };

  const handleSubmitEdit = (event) => {
    event.preventDefault();

    if (!editingParticipant) return;

    handleUpdateParticipant(editingParticipant);
  };

  const handleGenerateDraw = () => {
    const isRedraw = Boolean(drawResult);

    const confirmationMessage = isRedraw
      ? "Ya existe un sorteo. ¿Estás seguro de que querés generar uno nuevo? El resultado anterior será reemplazado."
      : "¿Estás seguro de que querés realizar el sorteo? Se generarán las asignaciones de todos los participantes.";

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    const result = generateDraw(participants);

    if (!result.success) {
      setMessage(result.error);
      setMessageType("error");
      return;
    }

    const saved = saveDraw(participants, result.assignments);

    if (!saved) {
      setMessage(
        "El sorteo se generó, pero no se pudo guardar. Revisá el almacenamiento del navegador.",
      );
      setMessageType("error");
      return;
    }

    setDrawResult(result.assignments);

    // Evita mostrar una notificación duplicada.
    setMessage("");
    setMessageType("");
  };

  const getPartnerName = (participant) => {
    if (!participant.parejaId) return null;

    const partner = participants.find(
      (item) => item.id === participant.parejaId,
    );

    return partner ? partner.nombre : null;
  };

  const coupleCount =
    participants.filter((participant) => participant.parejaId).length / 2;

  return (
    <main className="home-container">
      <header className="home-header">
        <div className="logo-container">
          <Gift size={32} />

          <div>
            <h1>Amigo Invisible</h1>
            <p>Organizá tu sorteo de Navidad</p>
          </div>
        </div>

        <div className="header-counter">
          <Users size={20} />
          <span>{participants.length} participantes</span>
        </div>
      </header>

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
                        "",
                      ),
                    })
                  }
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
                  required
                />
              </div>

              <button type="submit" className="btn-add-participant">
                Guardar cambios
              </button>

              <button
                type="button"
                className="btn-cancel"
                onClick={handleCancelEdit}
              >
                Cancelar
              </button>
            </form>
          ) : (
            <ParticipantForm onAddParticipant={handleAddParticipant} />
          )}

          <CoupleSelector
            participants={participants}
            onSetCouple={handleSetCouple}
          />
        </div>

        <div className="home-main">
          <ParticipantList
            participants={participants}
            onEditParticipant={handleEditParticipant}
            onDeleteParticipant={handleDeleteParticipant}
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
            <span>{participants.length} participantes</span>
          </div>

          <div>
            <Gift size={20} />
            <span>{coupleCount} parejas registradas</span>
          </div>
        </div>

        <button
          type="button"
          className="btn-draw"
          onClick={handleGenerateDraw}
          disabled={participants.length < 2}
        >
          <Shuffle size={20} />
          {drawResult ? "Volver a sortear" : "Realizar sorteo"}
        </button>

        {participants.length < 2 && (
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
