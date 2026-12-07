import { useState } from "react";
import { Heart, Link2 } from "lucide-react";

function CoupleSelector({ participants, onSetCouple }) {
  const [firstParticipant, setFirstParticipant] = useState("");
  const [secondParticipant, setSecondParticipant] = useState("");
  const [error, setError] = useState("");

  const availableParticipants = participants.filter(
    (participant) => !participant.parejaId
  );

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!firstParticipant || !secondParticipant) {
      setError("Seleccioná dos participantes.");
      return;
    }

    if (firstParticipant === secondParticipant) {
      setError("Una persona no puede ser su propia pareja.");
      return;
    }

    onSetCouple(firstParticipant, secondParticipant);

    setFirstParticipant("");
    setSecondParticipant("");
    setError("");
  };

  return (
    <section className="couple-selector">
      <div className="couple-header">
        <Heart size={22} />

        <div>
          <h2>Registrar parejas</h2>
          <p>Identificá a las personas que forman pareja.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="firstParticipant">
            Primer participante
          </label>

          <select
            id="firstParticipant"
            value={firstParticipant}
            onChange={(event) => {
              setFirstParticipant(event.target.value);
              setError("");
            }}
          >
            <option value="">Seleccionar participante</option>

            {availableParticipants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {participant.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="secondParticipant">
            Segundo participante
          </label>

          <select
            id="secondParticipant"
            value={secondParticipant}
            onChange={(event) => {
              setSecondParticipant(event.target.value);
              setError("");
            }}
          >
            <option value="">Seleccionar participante</option>

            {availableParticipants
              .filter(
                (participant) => participant.id !== firstParticipant
              )
              .map((participant) => (
                <option key={participant.id} value={participant.id}>
                  {participant.nombre}
                </option>
              ))}
          </select>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn-set-couple"
          disabled={availableParticipants.length < 2}
        >
          <Link2 size={18} />
          Vincular pareja
        </button>

        {availableParticipants.length < 2 && (
          <p className="form-hint">
            Necesitás al menos dos participantes sin pareja registrada.
          </p>
        )}
      </form>
    </section>
  );
}

export default CoupleSelector;