import { Mail, Phone, Pencil, Trash2, Heart } from "lucide-react";

function ParticipantCard({
  participant,
  partnerName,
  onEdit,
  onDelete,
}) {
  return (
    <article className="participant-card">
      <div className="participant-info">
        <div className="participant-name">
          <h3>{participant.nombre}</h3>

          {partnerName && (
            <span className="couple-badge">
              <Heart size={14} />
              Pareja: {partnerName}
            </span>
          )}
        </div>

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
          onClick={() => onEdit(participant)}
          className="btn-edit"
          aria-label={`Editar a ${participant.nombre}`}
        >
          <Pencil size={16} />
          Editar
        </button>

        <button
          type="button"
          onClick={() => onDelete(participant.id)}
          className="btn-delete"
          aria-label={`Eliminar a ${participant.nombre}`}
        >
          <Trash2 size={16} />
          Eliminar
        </button>
      </div>
    </article>
  );
}

export default ParticipantCard;