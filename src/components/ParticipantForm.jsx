import { useState } from "react";
import { UserPlus } from "lucide-react";

function ParticipantForm({ onAddParticipant }) {
  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    telefono: "",
  });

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

  const handleSubmit = (event) => {
    event.preventDefault();

    const { nombre, email, telefono } = formData;

    if (!nombre.trim() || !email.trim() || !telefono.trim()) {
      return;
    }

    const nameRegex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]+$/;

    if (!nameRegex.test(nombre.trim())) return;
    if (!emailRegex.test(email.trim())) return;
    if (!phoneRegex.test(telefono.trim())) return;

    const success = onAddParticipant(formData);

    if (!success) return;

    setFormData({
      nombre: "",
      email: "",
      telefono: "",
    });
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
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="email">Correo electrónico</label>

        <input
          type="email"
          id="email"
          name="email"
          placeholder="Ej: miguel@email.com"
          value={formData.email}
          onChange={handleChange}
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
          required
        />
      </div>

      <button type="submit" className="btn-add-participant">
        <UserPlus size={18} />
        Agregar participante
      </button>
    </form>
  );
}

export default ParticipantForm;