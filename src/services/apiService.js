const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/amigo-invisible-api`;

export const apiRequest = async (action, payload = {}, token = null) => {
  try {
    const body = {
      action,
      ...payload,
    };

    if (token) {
      body.token = token;
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error("El servidor devolvió una respuesta inválida.");
    }

    if (!response.ok || result.success === false) {
      throw new Error(
        result.message || "Ocurrió un error al comunicarse con el servidor."
      );
    }

    return result;
  } catch (error) {
    console.error(`Error en la solicitud "${action}":`, error);

    throw error;
  }
};