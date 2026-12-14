import { supabase } from "../lib/supabase";

export const testSupabaseConnection = async () => {
  const { data, error } = await supabase
    .from("sorteos")
    .select("id")
    .limit(1);

  if (error) {
    console.error("Error al conectar con Supabase:", error);
    return;
  }

  console.log("Conexión con Supabase exitosa.");
  console.log("Sorteos encontrados:", data);
};