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
      setRaffleError(error.message || "No se pudieron cargar los sorteos.");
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
      setRaffleError(error.message || "No se pudo crear el sorteo.");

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
    <main>
      <h1>Amigo Invisible</h1>

      <p>Sesión de administrador verificada correctamente.</p>

      <RaffleForm onCreate={handleCreateRaffle} loading={loadingCreate} />

      <section>
        <h2>Mis sorteos</h2>

        {loadingRaffles && <p>Cargando sorteos...</p>}

        {raffleError && <p role="alert">Error: {raffleError}</p>}

        {!loadingRaffles && !raffleError && raffles.length === 0 && (
          <p>Todavía no hay sorteos registrados.</p>
        )}

        {raffles.length > 0 && (
          <ul>
            {raffles.map((raffle) => (
              <li key={raffle.id}>
                <strong>{raffle.nombre}</strong>
                {" - "}
                {raffle.estado}

                {raffle.fecha_sorteo && <> - {raffle.fecha_sorteo}</>}

                {" "}

                <button type="button" onClick={() => setSelectedRaffle(raffle)}>
                  Administrar sorteo
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button type="button" onClick={handleLogout}>
        Cerrar sesión
      </button>
    </main>
  );
};

export default App;