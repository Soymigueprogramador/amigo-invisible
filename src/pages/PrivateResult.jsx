import { useEffect, useState } from "react";
import { getPrivateResult } from "../services/privateAccessService";

const PrivateResult = ({ token }) => {
  const [status, setStatus] = useState("loading");
  const [recipient, setRecipient] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadPrivateResult = async () => {
      if (!token) {
        setStatus("error");
        setErrorMessage("El enlace no es válido.");
        return;
      }

      try {
        const result = await getPrivateResult(token);

        if (!isMounted) return;

        if (!result?.recipient) {
          throw new Error("No se pudo obtener el resultado del sorteo.");
        }

        setRecipient(result.recipient);
        setStatus("success");
      } catch (error) {
        if (!isMounted) return;

        setErrorMessage(
          error.message || "No se pudo consultar el resultado."
        );
        setStatus("error");
      }
    };

    loadPrivateResult();

    return () => {
      isMounted = false;
    };
  }, [token]);

  return (
    <main className="private-result-page">
      <section className="private-result-card">
        <h1>Amigo Invisible</h1>

        {status === "loading" && (
          <div className="private-result-loading">
            <p>Consultando tu resultado...</p>
          </div>
        )}

        {status === "error" && (
          <div className="private-result-error">
            <h2>No pudimos mostrar tu resultado</h2>
            <p>{errorMessage}</p>
          </div>
        )}

        {status === "success" && (
          <div className="private-result-success">
            <h2>¡Tu amigo invisible es!</h2>
            <p className="private-result-recipient">{recipient}</p>
            <p>¡Ahora ya sabés a quién tenés que sorprender!</p>
          </div>
        )}
      </section>
    </main>
  );
};

export default PrivateResult;