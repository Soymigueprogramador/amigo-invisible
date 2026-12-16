import { useState } from "react";

const RaffleForm = ({ onCreate, loading }) => {
  const [nombre, setNombre] = useState("");
  const [fechaSorteo, setFechaSorteo] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleNameChange = (event) => {
    const value = event.target.value;
    const cleanedValue = value.replace(/[^\p{L}\s]/gu, "");

    setNombre(cleanedValue);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!nombre.trim()) {
      setError("El nombre del sorteo es obligatorio.");
      return;
    }

    if (!/^\p{L}+(?:\s+\p{L}+)*$/u.test(nombre.trim())) {
      setError("El nombre solamente puede contener letras y espacios.");
      return;
    }

    try {
      const created = await onCreate({
        nombre: nombre.trim(),
        fecha_sorteo: fechaSorteo || null,
      });

      if (created) {
        setNombre("");
        setFechaSorteo("");
        setSuccess("¡Sorteo creado correctamente!");
      }
    } catch (error) {
      setError(error.message || "No se pudo crear el sorteo.");
    }
  };

  return (
    <section className="raffle-form-card">
      <div className="raffle-form-card__header">
        <h2>Crear nuevo sorteo</h2>
        <p>Organizá un nuevo intercambio de regalos.</p>
      </div>

      <form className="raffle-form" onSubmit={handleSubmit}>
        <div className="raffle-form__field">
          <label htmlFor="raffle-name">Nombre del sorteo</label>

          <input
            id="raffle-name"
            type="text"
            value={nombre}
            onChange={handleNameChange}
            placeholder="Ej.: Navidad Familiar"
            maxLength={100}
            disabled={loading}
          />
        </div>

        <div className="raffle-form__field">
          <label htmlFor="raffle-date">
            Fecha del sorteo <span>(opcional)</span>
          </label>

          <input
            id="raffle-date"
            type="date"
            value={fechaSorteo}
            onChange={(event) => {
              setFechaSorteo(event.target.value);
              setError("");
              setSuccess("");
            }}
            disabled={loading}
          />
        </div>

        {error && (
          <p className="raffle-form__message raffle-form__message--error" role="alert" aria-live="assertive">
            {error}
          </p>
        )}

        {success && (
          <p className="raffle-form__message raffle-form__message--success" role="status" aria-live="polite">
            {success}
          </p>
        )}

        <button
          className="raffle-form__submit"
          type="submit"
          disabled={loading}
        >
          {loading ? "Creando sorteo..." : "Crear sorteo"}
        </button>
      </form>
    </section>
  );
};

export default RaffleForm;