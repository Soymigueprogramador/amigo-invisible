import { useState } from "react";
import { UserPlus } from "lucide-react";

function ParticipantForm({ onAddParticipant, disabled = false }) {
  const [formData, setFormData] = useState({
    nombre: "",
    telefono: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    let sanitizedValue = value;

    if (name === "nombre") {
      sanitizedValue = value.replace(
        /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]/g,
        ""
      );
    }

    if (name === "telefono") {
      sanitizedValue = value.replace(/\D/g, "");
    }

    setFormData((prev) => ({
      ...prev,
      [name]: sanitizedValue,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || disabled) return;

    const { nombre, telefono } = formData;

    if (!nombre.trim() || !telefono.trim()) return;

    const nameRegex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/;
    const phoneRegex = /^[0-9]+$/;

    if (!nameRegex.test(nombre.trim())) return;
    if (!phoneRegex.test(telefono.trim())) return;

    try {
      setSubmitting(true);

      const success = await onAddParticipant({
        nombre: nombre.trim(),
        telefono: telefono.trim(),
      });

      if (!success) return;

      setFormData({
        nombre: "",
        telefono: "",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="participant-form">
      <div className="form-header">
        <UserPlus size={22} />
        <h2>Agregar participante</h2>
      </div>

      <div className="form-group">
        <label htmlFor="nombre">Nombre completo</label>

        <input
          type="text"
          id="nombre"
          name="nombre"
          placeholder="Ej: Miguel Salazar"
          value={formData.nombre}
          onChange={handleChange}
          disabled={disabled || submitting}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="telefono">Teléfono</label>

        <input
          type="tel"
          id="telefono"
          name="telefono"
          placeholder="Ej: 1123456789"
          value={formData.telefono}
          onChange={handleChange}
          inputMode="numeric"
          disabled={disabled || submitting}
          required
        />
      </div>

      <button
        type="submit"
        className="btn-add-participant"
        disabled={disabled || submitting}
      >
        <UserPlus size={18} />
        {submitting ? "Guardando..." : "Agregar participante"}
      </button>
    </form>
  );
}

export default ParticipantForm;