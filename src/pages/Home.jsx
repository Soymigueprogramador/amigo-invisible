import { useEffect, useState } from "react";
import {
  Gift,
  Users,
  Shuffle,
  CheckCircle,
  ArrowLeft,
  Link,
  Copy,
  RefreshCw,
} from "lucide-react";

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

import {
  getPrivateAccessStatus,
  generatePrivateLinks,
} from "../services/privateAccessService";

function Home({ raffle, token, onBack, onRaffleUpdated }) {
  const [participants, setParticipants] = useState([]);
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [drawResult, setDrawResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState(false);
  const [drawLoading, setDrawLoading] = useState(false);

  const [privateAccessStatus, setPrivateAccessStatus] = useState(null);
  const [privateLinks, setPrivateLinks] = useState([]);
  const [privateLinksLoading, setPrivateLinksLoading] = useState(false);
  const [copiedParticipantId, setCopiedParticipantId] = useState(null);

  const drawCompleted = raffle?.estado === "realizado";
  const raffleClosed = raffle?.estado === "cerrado";
  const participantsLocked = drawCompleted || raffleClosed;

  const drawReady =
    drawCompleted &&
    Array.isArray(drawResult) &&
    participants.length >= 2 &&
    drawResult.length === participants.length;

  useEffect(() => {
    let active = true;

    const loadRaffleData = async () => {
      try {
        setLoading(true);
        setMessage("");
        setDrawResult(null);
        setParticipants([]);
        setPrivateAccessStatus(null);
        setPrivateLinks([]);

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

        if (raffle.estado === "realizado") {
          try {
            const status = await getPrivateAccessStatus(
              raffle.id,
              token
            );

            if (!active) return;

            setPrivateAccessStatus(status);

            if (status.inconsistent) {
              setMessage(
                "Se detectó una inconsistencia en los enlaces privados. No se podrán generar nuevos enlaces hasta revisar el problema."
              );
              setMessageType("error");
            }
          } catch (error) {
            if (!active) return;

            setMessage(
              error.message ||
                "No se pudo consultar el estado de los enlaces privados."
            );
            setMessageType("error");
          }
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
  }, [raffle?.id, raffle?.estado, token]);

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

      setPrivateAccessStatus({
        generated: false,
        inconsistent: false,
        total: 0,
        expected: participants.length,
      });

      showMessage("¡Sorteo guardado correctamente!", "success");
    } catch (error) {
      showMessage(
        error.message || "No se pudo guardar el resultado del sorteo."
      );
    } finally {
      setDrawLoading(false);
    }
  };

  const handleGeneratePrivateLinks = async () => {
    if (
      !drawReady ||
      !privateAccessStatus ||
      privateAccessStatus.inconsistent ||
      privateLinksLoading
    ) {
      return;
    }

    const alreadyGenerated = privateAccessStatus.generated;

    const confirmationMessage = alreadyGenerated
      ? "Ya existen enlaces privados para este sorteo.\n\nSi continuás, se generarán enlaces nuevos y los anteriores dejarán de funcionar.\n\n¿Querés regenerarlos?"
      : "Se generará un enlace privado para cada participante.\n\nCada enlace permitirá consultar exclusivamente el nombre de su destinatario.\n\n¿Querés continuar?";

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    try {
      setPrivateLinksLoading(true);
      setMessage("");

      const result = await generatePrivateLinks(raffle.id, token);

      if (!result.links || result.links.length !== participants.length) {
        throw new Error(
          "La respuesta del servidor no contiene todos los enlaces esperados."
        );
      }

      const generatedLinks = result.links.map((link) => ({
        ...link,
        url: `${window.location.origin}/resultado/${link.token}`,
      }));

      setPrivateLinks(generatedLinks);

      setPrivateAccessStatus({
        generated: true,
        inconsistent: false,
        total: result.total,
        expected: participants.length,
      });

      showMessage(
        "Enlaces generados correctamente. Copialos y guardalos antes de salir de esta pantalla.",
        "success"
      );
    } catch (error) {
      showMessage(
        error.message || "No se pudieron generar los enlaces privados."
      );
    } finally {
      setPrivateLinksLoading(false);
    }
  };

  const handleCopyPrivateLink = async (participantId, url) => {
    try {
      await navigator.clipboard.writeText(url);

      setCopiedParticipantId(participantId);

      window.setTimeout(() => {
        setCopiedParticipantId((current) =>
          current === participantId ? null : current
        );
      }, 2000);
    } catch {
      showMessage(
        "No se pudo copiar el enlace. Intentá copiarlo manualmente."
      );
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
          disabled={
            operationLoading ||
            drawLoading ||
            privateLinksLoading
          }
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

      {drawCompleted && (
        <section className="draw-section private-links-section">
          <div className="draw-header">
            <Link size={26} />

            <div>
              <h2>Enlaces privados</h2>
              <p>
                Generá un enlace individual para cada participante.
              </p>
            </div>
          </div>

          {!drawReady && (
            <div className="status-message error" role="status">
              No se pudo verificar que todas las asignaciones estén cargadas.
              Por seguridad, la generación de enlaces está bloqueada.
            </div>
          )}

          {privateAccessStatus?.inconsistent && (
            <div className="status-message error" role="alert">
              La cantidad de enlaces almacenados no coincide con la cantidad
              de participantes. No se permite generar nuevos enlaces.
            </div>
          )}

          {privateAccessStatus?.generated && (
            <div className="draw-success" role="status">
              <CheckCircle size={22} />

              <div>
                <h3>Enlaces generados</h3>
                <p>
                  Hay {privateAccessStatus.total} enlaces privados registrados
                  para este sorteo.
                </p>
              </div>
            </div>
          )}

          {!privateAccessStatus && (
            <p className="form-hint">
              No se pudo consultar el estado de los enlaces. Podés volver a
              cargar el sorteo para intentarlo nuevamente.
            </p>
          )}

          {privateAccessStatus?.generated && privateLinks.length === 0 && (
            <p className="form-hint">
              Los enlaces ya existen, pero sus tokens no se pueden recuperar
              después de abandonar esta pantalla o recargarla. Si necesitás
              compartirlos nuevamente, tendrás que regenerarlos. Los enlaces
              anteriores dejarán de funcionar.
            </p>
          )}

          {privateLinks.length > 0 && (
            <>
              <div className="status-message success" role="status">
                Copiá y guardá todos los enlaces. Esta es la única oportunidad
                de recuperar estos tokens.
              </div>

              <div className="participants-container">
                {privateLinks.map((link) => (
                  <article
                    className="participant-card"
                    key={link.participante_id}
                  >
                    <div>
                      <h3>{link.nombre}</h3>
                      <p>Enlace privado individual</p>
                    </div>

                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() =>
                        handleCopyPrivateLink(
                          link.participante_id,
                          link.url
                        )
                      }
                      disabled={privateLinksLoading}
                    >
                      <Copy size={18} />
                      {copiedParticipantId === link.participante_id
                        ? "Copiado"
                        : "Copiar enlace"}
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}

          <button
            type="button"
            className="btn-draw"
            onClick={handleGeneratePrivateLinks}
            disabled={
              !drawReady ||
              !privateAccessStatus ||
              privateAccessStatus.inconsistent ||
              privateLinksLoading
            }
          >
            {privateLinksLoading ? (
              <>
                <RefreshCw size={20} />
                Generando enlaces...
              </>
            ) : privateAccessStatus?.generated ? (
              <>
                <RefreshCw size={20} />
                Regenerar enlaces privados
              </>
            ) : (
              <>
                <Link size={20} />
                Generar enlaces privados
              </>
            )}
          </button>

          <p className="form-hint">
            Cada enlace permite consultar únicamente el nombre del destinatario
            asignado. No compartas un mismo enlace con varios participantes.
          </p>
        </section>
      )}
    </main>
  );
}

export default Home;