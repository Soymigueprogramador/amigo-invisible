import { useState } from "react";
import { loginAdmin } from "../services/authService";

const AdminLogin = ({ onLogin }) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!password.trim()) {
      setError("Ingresá la contraseña de administrador.");
      return;
    }

    try {
      setLoading(true);

      const result = await loginAdmin(password);

      if (!result.token) {
        throw new Error("El servidor no devolvió un token de sesión.");
      }

      onLogin(result.token);
    } catch (error) {
      setError(error.message || "No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login">
      <form className="admin-login__form" onSubmit={handleSubmit}>
        <h1>Amigo Invisible</h1>
        <p>Ingresá la contraseña para administrar los sorteos.</p>

        <label htmlFor="admin-password">
          Contraseña de administrador
        </label>

        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Ingresá tu contraseña"
          autoComplete="current-password"
          disabled={loading}
        />

        {error && (
          <p className="admin-login__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
};

export default AdminLogin;