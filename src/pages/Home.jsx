import { useEffect, useState } from "react";
import { Gift, Users } from "lucide-react";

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
} from "../services/participantService";

function Home() {
  const [participants, setParticipants] = useState([]);
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  useEffect(() => {
    setParticipants(getParticipants());
  }, []);

  const handleAddParticipant = (participant) => {
    const normalizedEmail = participant.email.trim().toLowerCase();

    const emailExists = participants.some(
      (item) => item.email.trim().toLowerCase() === normalizedEmail
    );

    if (emailExists) {
      setMessage("Este correo electrónico ya está registrado.");
      setMessageType("error");
      return false;
    }

    const success = addParticipant(participant);

    if (!success) {
      setMessage("No se pudo guardar el participante.");
      setMessageType("error");
      return false;
    }

    setParticipants(getParticipants());
    setMessage("Participante agregado correctamente.");
    setMessageType("success");

    return true;
  };

  const handleUpdateParticipant = (participant) => {
    const nameRegex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/;
    const phoneRegex = /^[0-9]+$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nameRegex.test(participant.nombre.trim())) {
      setMessage("El nombre solamente puede contener letras.");
      setMessageType("error");
      return;
    }

    if (!emailRegex.test(participant.email.trim())) {
      setMessage("Ingresá un correo electrónico válido.");
      setMessageType("error");
      return;
    }

    if (!phoneRegex.test(participant.telefono.trim())) {
      setMessage("El teléfono solamente puede contener números.");
      setMessageType("error");
      return;
    }

    const emailExists = participants.some(
      (item) =>
        item.id !== participant.id &&
        item.email.trim().toLowerCase() ===
          participant.email.trim().toLowerCase()
    );

    if (emailExists) {
      setMessage("Este correo electrónico ya está registrado.");
      setMessageType("error");
      return;
    }

    const success = updateParticipant(participant.id, {
      nombre: participant.nombre.trim(),
      email: participant.email.trim(),
      telefono: participant.telefono.trim(),
    });

    if (success) {
      setParticipants(getParticipants());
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
      "¿Estás seguro de que querés eliminar este participante?"
    );

    if (!confirmed) return;

    const success = deleteParticipant(id);

    if (success) {
      setParticipants(getParticipants());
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
      setParticipants(getParticipants());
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

  const getPartnerName = (participant) => {
    if (!participant.parejaId) return null;

    const partner = participants.find(
      (item) => item.id === participant.parejaId
    );

    return partner ? partner.nombre : null;
  };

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
                        ""
                      ),
                    })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="editEmail">Correo electrónico</label>

                <input
                  id="editEmail"
                  type="email"
                  value={editingParticipant.email}
                  onChange={(event) =>
                    setEditingParticipant({
                      ...editingParticipant,
                      email: event.target.value,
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
    </main>
  );
}

export default Home;