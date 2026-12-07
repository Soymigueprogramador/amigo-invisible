import { Users, UserRound, Mail, Phone } from "lucide-react";

function ParticipantList({ participants, onEditParticipant, onDeleteParticipant }) {
  return (
    <section className="participant-list">
      <div className="list-header">
        <div>
          <h2>Participantes</h2>
          <p>Personas inscriptas en el sorteo</p>
        </div>

        <span className="participant-count">
          <Users size={18} />
          {participants.length}
        </span>
      </div>

      {participants.length === 0 ? (
        <div className="empty-state">
          <UserRound size={40} />

          <h3>Todavía no hay participantes</h3>

          <p>Agregá personas para comenzar a organizar el sorteo.</p>
        </div>
      ) : (
        <div className="participants-container">
          {participants.map((participant) => (
            <article key={participant.id} className="participant-card">
              <div className="participant-info">
                <h3>{participant.nombre}</h3>

                <p>
                  <Mail size={15} />
                  {participant.email}
                </p>

                <p>
                  <Phone size={15} />
                  {participant.telefono}
                </p>
              </div>

              <div className="participant-actions">
                <button
                  type="button"
                  onClick={() => onEditParticipant(participant)}
                  className="btn-edit"
                  aria-label={`Editar a ${participant.nombre}`}
                >
                  Editar
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteParticipant(participant.id)}
                  className="btn-delete"
                  aria-label={`Eliminar a ${participant.nombre}`}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default ParticipantList;