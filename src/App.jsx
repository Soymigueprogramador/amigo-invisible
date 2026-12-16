import { useCallback, useEffect, useState } from "react";
import "./index.css";

import AdminLogin from "./components/AdminLogin";
import RaffleForm from "./components/RaffleForm";
import Home from "./pages/Home";
import PrivateResult from "./pages/PrivateResult";

import { verifyAdminSession } from "./services/authService";
import { getRaffles, createRaffle } from "./services/raffleService";

const App = () => {
  const privateResultMatch = window.location.pathname.match(
    /^\/resultado\/([^/]+)\/?$/
  );

  let privateToken = null;

  if (privateResultMatch) {
    try {
      privateToken = decodeURIComponent(privateResultMatch[1]);
    } catch {
      privateToken = "";
    }
  }

  const [token, setToken] = useState(null);
  const [checkingSession, setCheckingSession] = useState(false);
  const [sessionValid, setSessionValid] = useState(false);

  const [raffles, setRaffles] = useState([]);
  const [selectedRaffle, setSelectedRaffle] = useState(null);

  const [loadingRaffles, setLoadingRaffles] = useState(false);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [raffleError, setRaffleError] = useState("");

  const handleLogin = (adminToken) => {
    setSessionValid(false);
    setToken(adminToken);
  };

  const handleLogout = () => {
    setToken(null);
    setSessionValid(false);
    setRaffles([]);
    setSelectedRaffle(null);
    setRaffleError("");
  };

  useEffect(() => {
    if (!token) {
      setSessionValid(false);
      setCheckingSession(false);
      return;
    }

    let cancelled = false;

    const validateSession = async () => {
      try {
        setCheckingSession(true);
        setSessionValid(false);

        const isValid = await verifyAdminSession(token);

        if (cancelled) return;

        setSessionValid(isValid);

        if (!isValid) {
          setToken(null);
          setRaffles([]);
          setSelectedRaffle(null);
        }
      } catch (error) {
        if (cancelled) return;

        console.error("Error al verificar la sesión:", error);
        setSessionValid(false);
        setToken(null);
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    };

    validateSession();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const loadRaffles = useCallback(async () => {
    if (!token) return;

    try {
      setLoadingRaffles(true);
      setRaffleError("");

      const result = await getRaffles(token);

      setRaffles(result.raffles || []);
    } catch (error) {
      setRaffleError(
        error.message || "No se pudieron cargar los sorteos."
      );
    } finally {
      setLoadingRaffles(false);
    }
  }, [token]);

  useEffect(() => {
    if (!sessionValid || !token) return;

    loadRaffles();
  }, [sessionValid, token, loadRaffles]);

  const handleCreateRaffle = async (raffleData) => {
    try {
      setLoadingCreate(true);
      setRaffleError("");

      await createRaffle(raffleData, token);
      await loadRaffles();

      return true;
    } catch (error) {
      setRaffleError(
        error.message || "No se pudo crear el sorteo."
      );

      return false;
    } finally {
      setLoadingCreate(false);
    }
  };

  const handleBackToRaffles = async () => {
    setSelectedRaffle(null);
    await loadRaffles();
  };

  const handleRaffleUpdated = (updatedRaffle) => {
    setSelectedRaffle(updatedRaffle);

    setRaffles((currentRaffles) =>
      currentRaffles.map((raffle) =>
        raffle.id === updatedRaffle.id ? updatedRaffle : raffle
      )
    );
  };

  // La ruta pública se resuelve antes de exigir autenticación.
  if (privateResultMatch) {
    return <PrivateResult token={privateToken} />;
  }

  if (!token) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  if (checkingSession) {
    return <p>Verificando sesión...</p>;
  }

  if (!sessionValid) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  if (selectedRaffle) {
    return (
      <Home
        raffle={selectedRaffle}
        token={token}
        onBack={handleBackToRaffles}
        onRaffleUpdated={handleRaffleUpdated}
      />
    );
  }

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard__header">
        <div>
          <h1>Amigo Invisible</h1>
          <p>Panel de administración</p>
        </div>

        <button
          className="admin-dashboard__logout"
          type="button"
          onClick={handleLogout}
        >
          Cerrar sesión
        </button>
      </header>

      <div className="admin-dashboard__status">
        <span className="admin-dashboard__status-indicator"></span>
        Sesión de administrador verificada correctamente.
      </div>

      <RaffleForm
        onCreate={handleCreateRaffle}
        loading={loadingCreate}
      />

      <section className="raffles-section">
        <div className="raffles-section__header">
          <div>
            <h2>Mis sorteos</h2>
            <p>Administrá los sorteos que hayas creado.</p>
          </div>

          <span className="raffles-section__count">
            {raffles.length}
          </span>
        </div>

        {loadingRaffles && (
          <p className="raffles-section__message">
            Cargando sorteos...
          </p>
        )}

        {raffleError && (
          <p className="raffles-section__error" role="alert">
            Error: {raffleError}
          </p>
        )}

        {!loadingRaffles && !raffleError && raffles.length === 0 && (
          <div className="raffles-empty">
            <h3>Todavía no hay sorteos</h3>
            <p>
              Cuando crees tu primer sorteo, aparecerá en esta sección.
            </p>
          </div>
        )}

        {raffles.length > 0 && (
          <div className="raffles-list">
            {raffles.map((raffle) => (
              <article className="raffle-card" key={raffle.id}>
                <div className="raffle-card__info">
                  <h3>{raffle.nombre}</h3>

                  <div className="raffle-card__details">
                    <span className="raffle-card__status">
                      {raffle.estado}
                    </span>

                    {raffle.fecha_sorteo && (
                      <span>{raffle.fecha_sorteo}</span>
                    )}
                  </div>
                </div>

                <button
                  className="raffle-card__button"
                  type="button"
                  onClick={() => setSelectedRaffle(raffle)}
                >
                  Administrar sorteo
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default App;