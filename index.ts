import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");

if (!supabaseUrl || !secretKeysRaw) {
  throw new Error("Faltan las variables de conexión de Supabase");
}

const secretKeys = JSON.parse(secretKeysRaw) as Record<string, string>;
const supabaseSecretKey = secretKeys.default;

if (!supabaseSecretKey) {
  throw new Error("No se encontró la clave secreta predeterminada");
}

const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseSecretKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const protectedActions = [
  "verify_session",
  "get_raffles",
  "create_raffle",
  "get_participants",
  "create_participant",
  "update_participant",
  "delete_participant",
  "set_couple",
  "save_draw",
  "get_draw",
  "generate_private_links",
  "get_private_access_status",
];

function base64UrlEncode(data: Uint8Array): string {
  let binary = "";

  for (const byte of data) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(value: string): Uint8Array {
  const normalized = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded =
    normalized + "=".repeat((4 - normalized.length % 4) % 4);

  const binary = atob(padded);

  return Uint8Array.from(binary, (character) =>
    character.charCodeAt(0)
  );
}

function encodeJson(data: unknown): string {
  return base64UrlEncode(
    encoder.encode(JSON.stringify(data)),
  );
}

async function createToken(secret: string): Promise<string> {
  const header = {
    alg: "HS256",
    typ: "JWT",
  };

  const now = Math.floor(Date.now() / 1000);

  const payload = {
    iss: "amigo-invisible",
    aud: "admin",
    role: "organizer",
    iat: now,
    exp: now + 1800,
    jti: crypto.randomUUID(),
  };

  const unsignedToken =
    `${encodeJson(header)}.${encodeJson(payload)}`;

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(unsignedToken),
  );

  return `${unsignedToken}.${base64UrlEncode(
    new Uint8Array(signature),
  )}`;
}

async function verifyToken(
  token: string,
  secret: string,
): Promise<boolean> {
  try {
    const parts = token.split(".");

    if (parts.length !== 3) {
      return false;
    }

    const [encodedHeader, encodedPayload, encodedSignature] =
      parts;

    const header = JSON.parse(
      decoder.decode(base64UrlDecode(encodedHeader)),
    );

    const payload = JSON.parse(
      decoder.decode(base64UrlDecode(encodedPayload)),
    );

    if (
      header.alg !== "HS256" ||
      header.typ !== "JWT"
    ) {
      return false;
    }

    const now = Math.floor(Date.now() / 1000);

    if (
      payload.iss !== "amigo-invisible" ||
      payload.aud !== "admin" ||
      payload.role !== "organizer" ||
      typeof payload.iat !== "number" ||
      typeof payload.exp !== "number" ||
      typeof payload.jti !== "string" ||
      payload.exp <= now ||
      payload.iat > now + 60 ||
      payload.exp - payload.iat !== 1800
    ) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      {
        name: "HMAC",
        hash: "SHA-256",
      },
      false,
      ["verify"],
    );

    return await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlDecode(encodedSignature),
      encoder.encode(`${encodedHeader}.${encodedPayload}`),
    );
  } catch {
    return false;
  }
}

async function comparePasswords(
  received: string,
  expected: string,
): Promise<boolean> {
  const receivedHash = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(received),
  );

  const expectedHash = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(expected),
  );

  const a = new Uint8Array(receivedHash);
  const b = new Uint8Array(expectedHash);

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a[i] ^ b[i];
  }

  return difference === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(value),
  );

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function createIpHash(
  ip: string,
  secret: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(ip),
  );

  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function generatePrivateToken(): string {
  const randomBytes = new Uint8Array(32);

  crypto.getRandomValues(randomBytes);

  return base64UrlEncode(randomBytes);
}

function jsonResponse(
  data: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isValidUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}

function isValidName(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 100 &&
    /^\p{L}+(?:[ '\-]\p{L}+)*$/u.test(value)
  );
}

function isValidPhone(value: string): boolean {
  return /^\d{6,20}$/.test(value);
}

function databaseErrorResponse(
  error: { code?: string; message?: string },
  operation: string,
): Response {
  console.error(`Error en ${operation}:`, error);

  if (error.code === "23505") {
    return jsonResponse(
      {
        success: false,
        message: "Ya existe un participante con ese nombre en este sorteo.",
      },
      409,
    );
  }

  if (error.code === "23503") {
    return jsonResponse(
      {
        success: false,
        message: "El sorteo o alguno de los participantes indicados no existe.",
      },
      400,
    );
  }

  if (error.code === "P0001") {
    return jsonResponse(
      {
        success: false,
        message: error.message || "La operación no pudo completarse por una validación.",
      },
      400,
    );
  }

  return jsonResponse(
    {
      success: false,
      message: `No se pudo completar la operación: ${operation}.`,
    },
    500,
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      {
        success: false,
        message: "Método no permitido",
      },
      405,
    );
  }

  try {
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");
    const tokenSecret = Deno.env.get("ADMIN_TOKEN_SECRET");

    if (!adminPassword || !tokenSecret) {
      throw new Error("Faltan secretos de configuración");
    }

    if (tokenSecret.length < 32) {
      throw new Error(
        "ADMIN_TOKEN_SECRET debe tener al menos 32 caracteres",
      );
    }

    const body = await req.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return jsonResponse(
        {
          success: false,
          message: "Solicitud inválida",
        },
        400,
      );
    }

    if (typeof body.action !== "string") {
      return jsonResponse(
        {
          success: false,
          message: "Acción no válida",
        },
        400,
      );
    }

    if (protectedActions.includes(body.action)) {
      if (
        typeof body.token !== "string" ||
        body.token.length === 0 ||
        body.token.length > 4096
      ) {
        return jsonResponse(
          {
            success: false,
            message: "Token inválido",
          },
          400,
        );
      }

      const isValid = await verifyToken(
        body.token,
        tokenSecret,
      );

      if (!isValid) {
        return jsonResponse(
          {
            success: false,
            message: "Sesión inválida o vencida",
          },
          401,
        );
      }
    }

    if (body.action === "verify_session") {
      return jsonResponse({
        success: true,
        authenticated: true,
        role: "organizer",
        message: "Sesión válida",
      });
    }

    if (body.action === "get_raffles") {
      const { data, error } = await supabaseAdmin
        .from("sorteos")
        .select("id, nombre, fecha_sorteo, estado, creado_en")
        .order("creado_en", { ascending: false });

      if (error) {
        return databaseErrorResponse(error, "consultar sorteos");
      }

      return jsonResponse({
        success: true,
        raffles: data,
        total: data.length,
        message: "Sorteos obtenidos correctamente",
      });
    }

    if (body.action === "create_raffle") {
      if (typeof body.nombre !== "string") {
        return jsonResponse(
          {
            success: false,
            message: "El nombre del sorteo debe ser un texto válido",
          },
          400,
        );
      }

      const nombre = body.nombre.trim();

      if (
        !/^\p{L}+(?: \p{L}+)*$/u.test(nombre) ||
        nombre.length > 100
      ) {
        return jsonResponse(
          {
            success: false,
            message:
              "El nombre debe contener solamente letras y espacios, con un máximo de 100 caracteres",
          },
          400,
        );
      }

      const fechaSorteo =
        body.fecha_sorteo === null ||
        body.fecha_sorteo === undefined ||
        body.fecha_sorteo === ""
          ? null
          : body.fecha_sorteo;

      if (
        fechaSorteo !== null &&
        (
          typeof fechaSorteo !== "string" ||
          !isValidDate(fechaSorteo)
        )
      ) {
        return jsonResponse(
          {
            success: false,
            message: "La fecha del sorteo no es válida",
          },
          400,
        );
      }

      const { data, error } = await supabaseAdmin
        .from("sorteos")
        .insert({
          nombre,
          fecha_sorteo: fechaSorteo,
        })
        .select("id, nombre, fecha_sorteo, estado, creado_en")
        .single();

      if (error) {
        return databaseErrorResponse(error, "crear sorteo");
      }

      return jsonResponse(
        {
          success: true,
          sorteo: data,
          message: "Sorteo creado correctamente",
        },
        201,
      );
    }

    if (body.action === "get_participants") {
      if (!isValidUuid(body.sorteo_id)) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo no es válido",
          },
          400,
        );
      }

      const { data, error } = await supabaseAdmin
        .from("participantes")
        .select("id, sorteo_id, nombre, telefono, pareja_id, creado_en")
        .eq("sorteo_id", body.sorteo_id)
        .order("creado_en", { ascending: true });

      if (error) {
        return databaseErrorResponse(error, "consultar participantes");
      }

      return jsonResponse({
        success: true,
        participants: data,
        total: data.length,
        message: "Participantes obtenidos correctamente",
      });
    }

    if (body.action === "create_participant") {
      if (!isValidUuid(body.sorteo_id)) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo no es válido",
          },
          400,
        );
      }

      if (
        typeof body.nombre !== "string" ||
        typeof body.telefono !== "string"
      ) {
        return jsonResponse(
          {
            success: false,
            message: "El nombre y el teléfono son obligatorios",
          },
          400,
        );
      }

      const nombre = body.nombre.trim();
      const telefono = body.telefono.trim();

      if (!isValidName(nombre)) {
        return jsonResponse(
          {
            success: false,
            message:
              "El nombre debe contener solamente letras, espacios, apóstrofes o guiones, con un máximo de 100 caracteres",
          },
          400,
        );
      }

      if (!isValidPhone(telefono)) {
        return jsonResponse(
          {
            success: false,
            message: "El teléfono debe contener entre 6 y 20 números",
          },
          400,
        );
      }

      const { data, error } = await supabaseAdmin.rpc(
        "create_sorteo_participant",
        {
          p_sorteo_id: body.sorteo_id,
          p_nombre: nombre,
          p_telefono: telefono,
        },
      );

      if (error) {
        return databaseErrorResponse(error, "crear participante");
      }

      return jsonResponse(
        {
          success: true,
          participant: data,
          message: "Participante registrado correctamente",
        },
        201,
      );
    }

    if (body.action === "update_participant") {
      if (
        !isValidUuid(body.sorteo_id) ||
        !isValidUuid(body.participant_id)
      ) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo o participante no es válido",
          },
          400,
        );
      }

      if (
        typeof body.nombre !== "string" ||
        typeof body.telefono !== "string"
      ) {
        return jsonResponse(
          {
            success: false,
            message: "El nombre y el teléfono son obligatorios",
          },
          400,
        );
      }

      const nombre = body.nombre.trim();
      const telefono = body.telefono.trim();

      if (!isValidName(nombre)) {
        return jsonResponse(
          {
            success: false,
            message: "El nombre del participante no es válido",
          },
          400,
        );
      }

      if (!isValidPhone(telefono)) {
        return jsonResponse(
          {
            success: false,
            message: "El teléfono debe contener entre 6 y 20 números",
          },
          400,
        );
      }

      const { data, error } = await supabaseAdmin.rpc(
        "update_sorteo_participant",
        {
          p_sorteo_id: body.sorteo_id,
          p_participant_id: body.participant_id,
          p_nombre: nombre,
          p_telefono: telefono,
        },
      );

      if (error) {
        return databaseErrorResponse(error, "actualizar participante");
      }

      return jsonResponse({
        success: true,
        participant: data,
        message: "Participante actualizado correctamente",
      });
    }

    if (body.action === "delete_participant") {
      if (
        !isValidUuid(body.sorteo_id) ||
        !isValidUuid(body.participant_id)
      ) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo o participante no es válido",
          },
          400,
        );
      }

      const { error } = await supabaseAdmin.rpc(
        "delete_sorteo_participant",
        {
          p_sorteo_id: body.sorteo_id,
          p_participant_id: body.participant_id,
        },
      );

      if (error) {
        return databaseErrorResponse(error, "eliminar participante");
      }

      return jsonResponse({
        success: true,
        message: "Participante eliminado correctamente",
      });
    }

    if (body.action === "set_couple") {
      if (
        !isValidUuid(body.sorteo_id) ||
        !isValidUuid(body.first_id) ||
        !isValidUuid(body.second_id)
      ) {
        return jsonResponse(
          {
            success: false,
            message: "Los identificadores enviados no son válidos",
          },
          400,
        );
      }

      if (body.first_id === body.second_id) {
        return jsonResponse(
          {
            success: false,
            message: "Un participante no puede ser su propia pareja",
          },
          400,
        );
      }

      const { error } = await supabaseAdmin.rpc(
        "set_participant_couple",
        {
          p_sorteo_id: body.sorteo_id,
          p_first_id: body.first_id,
          p_second_id: body.second_id,
        },
      );

      if (error) {
        return databaseErrorResponse(error, "registrar pareja");
      }

      return jsonResponse({
        success: true,
        message: "Pareja registrada correctamente",
      });
    }

    if (body.action === "save_draw") {
      if (!isValidUuid(body.sorteo_id)) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo no es válido",
          },
          400,
        );
      }

      if (
        !Array.isArray(body.assignments) ||
        body.assignments.length < 2 ||
        body.assignments.length > 1000
      ) {
        return jsonResponse(
          {
            success: false,
            message: "La lista de asignaciones no es válida",
          },
          400,
        );
      }

      for (const assignment of body.assignments) {
        if (
          !assignment ||
          typeof assignment !== "object" ||
          Array.isArray(assignment) ||
          !isValidUuid(assignment.participante_id) ||
          !isValidUuid(assignment.destinatario_id)
        ) {
          return jsonResponse(
            {
              success: false,
              message: "Una o más asignaciones contienen identificadores inválidos",
            },
            400,
          );
        }
      }

      const allowRedraw = body.allow_redraw === true;

      if (
        body.allow_redraw !== undefined &&
        typeof body.allow_redraw !== "boolean"
      ) {
        return jsonResponse(
          {
            success: false,
            message: "El parámetro para volver a sortear no es válido",
          },
          400,
        );
      }

      const { data, error } = await supabaseAdmin.rpc(
        "save_sorteo_draw",
        {
          p_sorteo_id: body.sorteo_id,
          p_assignments: body.assignments,
          p_allow_redraw: allowRedraw,
        },
      );

      if (error) {
        return databaseErrorResponse(error, "guardar resultado del sorteo");
      }

      return jsonResponse({
        success: true,
        total: data,
        message: "Resultado del sorteo guardado correctamente",
      });
    }

    if (body.action === "get_draw") {
      if (!isValidUuid(body.sorteo_id)) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo no es válido",
          },
          400,
        );
      }

      const { data, error } = await supabaseAdmin
        .from("asignaciones")
        .select("participante_id, destinatario_id, creado_en")
        .eq("sorteo_id", body.sorteo_id)
        .order("creado_en", { ascending: true });

      if (error) {
        return databaseErrorResponse(error, "consultar resultado del sorteo");
      }

      return jsonResponse({
        success: true,
        assignments: data,
        total: data.length,
        message: data.length > 0
          ? "Resultado del sorteo obtenido correctamente"
          : "El sorteo todavía no tiene un resultado guardado",
      });
    }

    if (body.action === "get_private_access_status") {
      if (!isValidUuid(body.sorteo_id)) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo no es válido",
          },
          400,
        );
      }

      const { data: raffle, error: raffleError } = await supabaseAdmin
        .from("sorteos")
        .select("id, estado")
        .eq("id", body.sorteo_id)
        .maybeSingle();

      if (raffleError) {
        return databaseErrorResponse(
          raffleError,
          "consultar sorteo para verificar enlaces privados",
        );
      }

      if (!raffle) {
        return jsonResponse(
          {
            success: false,
            message: "El sorteo no existe",
          },
          404,
        );
      }

      const { count: participantCount, error: participantsError } =
        await supabaseAdmin
          .from("participantes")
          .select("id", { count: "exact", head: true })
          .eq("sorteo_id", body.sorteo_id);

      if (participantsError) {
        return databaseErrorResponse(
          participantsError,
          "consultar cantidad de participantes",
        );
      }

      const { count: accessCount, error: accessError } =
        await supabaseAdmin
          .from("accesos_privados")
          .select("id", { count: "exact", head: true })
          .eq("sorteo_id", body.sorteo_id);

      if (accessError) {
        return databaseErrorResponse(
          accessError,
          "consultar cantidad de enlaces privados",
        );
      }

      const expected = participantCount ?? 0;
      const total = accessCount ?? 0;

      const inconsistent =
        total > 0 && total !== expected;

      const generated =
        raffle.estado === "realizado" &&
        expected > 0 &&
        total === expected;

      let message = "Todavía no se generaron enlaces privados";

      if (raffle.estado !== "realizado") {
        message = "El sorteo todavía no está realizado";
      } else if (inconsistent) {
        message =
          "Se detectó una inconsistencia en la cantidad de enlaces privados";
      } else if (generated) {
        message = "Los enlaces privados ya fueron generados correctamente";
      }

      return jsonResponse({
        success: true,
        generated,
        inconsistent,
        total,
        expected,
        raffleStatus: raffle.estado,
        message,
      });
    }

    if (body.action === "generate_private_links") {
      if (!isValidUuid(body.sorteo_id)) {
        return jsonResponse(
          {
            success: false,
            message: "El identificador del sorteo no es válido",
          },
          400,
        );
      }

      const { data: raffle, error: raffleError } = await supabaseAdmin
        .from("sorteos")
        .select("id, estado")
        .eq("id", body.sorteo_id)
        .maybeSingle();

      if (raffleError) {
        return databaseErrorResponse(
          raffleError,
          "consultar sorteo para generar enlaces",
        );
      }

      if (!raffle) {
        return jsonResponse(
          {
            success: false,
            message: "El sorteo no existe",
          },
          404,
        );
      }

      if (raffle.estado !== "realizado") {
        return jsonResponse(
          {
            success: false,
            message: "Solo se pueden generar enlaces para sorteos realizados",
          },
          400,
        );
      }

      const { data: participants, error: participantsError } =
        await supabaseAdmin
          .from("participantes")
          .select("id, nombre")
          .eq("sorteo_id", body.sorteo_id)
          .order("creado_en", { ascending: true });

      if (participantsError) {
        return databaseErrorResponse(
          participantsError,
          "consultar participantes para generar enlaces",
        );
      }

      if (!participants || participants.length < 2) {
        return jsonResponse(
          {
            success: false,
            message: "El sorteo no tiene suficientes participantes",
          },
          400,
        );
      }

      const { count: assignmentCount, error: assignmentError } =
        await supabaseAdmin
          .from("asignaciones")
          .select("id", { count: "exact", head: true })
          .eq("sorteo_id", body.sorteo_id);

      if (assignmentError) {
        return databaseErrorResponse(
          assignmentError,
          "verificar asignaciones del sorteo",
        );
      }

      if (assignmentCount !== participants.length) {
        return jsonResponse(
          {
            success: false,
            message: "El resultado del sorteo está incompleto. No se pueden generar los enlaces",
          },
          400,
        );
      }

      const accesses: {
        participante_id: string;
        token_hash: string;
      }[] = [];

      const privateLinks: {
        participante_id: string;
        nombre: string;
        token: string;
      }[] = [];

      for (const participant of participants) {
        const privateToken = generatePrivateToken();
        const tokenHash = await sha256Hex(privateToken);

        accesses.push({
          participante_id: participant.id,
          token_hash: tokenHash,
        });

        privateLinks.push({
          participante_id: participant.id,
          nombre: participant.nombre,
          token: privateToken,
        });
      }

      const { data, error } = await supabaseAdmin.rpc(
        "generate_private_accesses",
        {
          p_sorteo_id: body.sorteo_id,
          p_accesses: accesses,
        },
      );

      if (error) {
        return databaseErrorResponse(
          error,
          "generar enlaces privados",
        );
      }

      if (data !== participants.length) {
        return jsonResponse(
          {
            success: false,
            message: "No se pudo verificar la generación completa de los enlaces",
          },
          500,
        );
      }

      return jsonResponse({
        success: true,
        total: data,
        links: privateLinks,
        message: "Enlaces privados generados correctamente. Guardá esta información porque los tokens no se pueden recuperar.",
      });
    }

    if (body.action === "get_private_result") {
      if (
        typeof body.private_token !== "string" ||
        body.private_token.length < 40 ||
        body.private_token.length > 100
      ) {
        return jsonResponse(
          {
            success: false,
            message: "El enlace privado no es válido",
          },
          400,
        );
      }

      if (!/^[A-Za-z0-9_-]+$/.test(body.private_token)) {
        return jsonResponse(
          {
            success: false,
            message: "El enlace privado no es válido",
          },
          400,
        );
      }

      const tokenHash = await sha256Hex(body.private_token);

      const { data: access, error: accessError } = await supabaseAdmin
        .from("accesos_privados")
        .select("id, sorteo_id, participante_id, utilizado_en")
        .eq("token_hash", tokenHash)
        .maybeSingle();

      if (accessError) {
        return databaseErrorResponse(
          accessError,
          "validar enlace privado",
        );
      }

      if (!access) {
        return jsonResponse(
          {
            success: false,
            message: "El enlace privado no existe o fue invalidado",
          },
          404,
        );
      }

      if (access.utilizado_en === null) {
        const { error: updateError } = await supabaseAdmin
          .from("accesos_privados")
          .update({
            utilizado_en: new Date().toISOString(),
          })
          .eq("id", access.id)
          .is("utilizado_en", null);

        if (updateError) {
          return databaseErrorResponse(
            updateError,
            "registrar apertura del enlace privado",
          );
        }
      }

      const { data: assignment, error: assignmentError } =
        await supabaseAdmin
          .from("asignaciones")
          .select("destinatario_id")
          .eq("sorteo_id", access.sorteo_id)
          .eq("participante_id", access.participante_id)
          .maybeSingle();

      if (assignmentError) {
        return databaseErrorResponse(
          assignmentError,
          "consultar resultado privado",
        );
      }

      if (!assignment) {
        return jsonResponse(
          {
            success: false,
            message: "No se encontró el resultado de este participante",
          },
          404,
        );
      }

      const { data: recipient, error: recipientError } =
        await supabaseAdmin
          .from("participantes")
          .select("nombre")
          .eq("id", assignment.destinatario_id)
          .eq("sorteo_id", access.sorteo_id)
          .maybeSingle();

      if (recipientError) {
        return databaseErrorResponse(
          recipientError,
          "consultar destinatario privado",
        );
      }

      if (!recipient) {
        return jsonResponse(
          {
            success: false,
            message: "No se encontró el destinatario asignado",
          },
          404,
        );
      }

      return jsonResponse({
        success: true,
        recipient: recipient.nombre,
        message: "Resultado obtenido correctamente",
      });
    }

    if (body.action !== "login") {
      return jsonResponse(
        {
          success: false,
          message: "Acción no válida",
        },
        400,
      );
    }

    if (
      typeof body.password !== "string" ||
      body.password.length === 0 ||
      body.password.length > 256
    ) {
      return jsonResponse(
        {
          success: false,
          message: "Solicitud inválida",
        },
        400,
      );
    }

    const rateLimitSecret = Deno.env.get("LOGIN_RATE_LIMIT_SECRET");

    if (!rateLimitSecret || rateLimitSecret.length < 32) {
      console.error("Falta LOGIN_RATE_LIMIT_SECRET o no es válido");

      return jsonResponse(
        {
          success: false,
          message: "El servicio de autenticación no está disponible temporalmente",
        },
        503,
      );
    }

    const clientIp = req.headers.get("cf-connecting-ip");

    if (
      !clientIp ||
      clientIp.length > 45 ||
      !/^[0-9a-fA-F:.]+$/.test(clientIp)
    ) {
      console.error("No se pudo identificar una IP válida para el login");

      return jsonResponse(
        {
          success: false,
          message: "No se pudo procesar la solicitud de autenticación",
        },
        503,
      );
    }

    const ipHash = await createIpHash(
      clientIp,
      rateLimitSecret,
    );

    const { data: rateLimitData, error: rateLimitError } =
      await supabaseAdmin.rpc("consume_login_attempt", {
        p_ip_hash: ipHash,
      });

    if (rateLimitError || !rateLimitData || rateLimitData.length === 0) {
      console.error(
        "Error al verificar el límite de intentos:",
        rateLimitError,
      );

      return jsonResponse(
        {
          success: false,
          message: "El servicio de autenticación no está disponible temporalmente",
        },
        503,
      );
    }

    const rateLimit = rateLimitData[0];

    if (
      !rateLimit ||
      typeof rateLimit.allowed !== "boolean" ||
      !Number.isFinite(Number(rateLimit.retry_after))
    ) {
      console.error("La respuesta del límite de intentos no es válida");

      return jsonResponse(
        {
          success: false,
          message: "El servicio de autenticación no está disponible temporalmente",
        },
        503,
      );
    }

    if (rateLimit.allowed === false) {
      const retryAfter = Math.max(
        1,
        Number(rateLimit.retry_after) || 900,
      );

      return new Response(
        JSON.stringify({
          success: false,
          message: "Demasiados intentos de inicio de sesión. Intentá nuevamente más tarde.",
        }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": String(retryAfter),
          },
        },
      );
    }

    const passwordIsValid = await comparePasswords(
      body.password,
      adminPassword,
    );

    if (!passwordIsValid) {
      return jsonResponse(
        {
          success: false,
          message: "Credenciales incorrectas",
        },
        401,
      );
    }

    const token = await createToken(tokenSecret);

    return jsonResponse({
      success: true,
      token,
      expiresIn: 1800,
      message: "Autenticación correcta",
    });
  } catch (error) {
    console.error("Error en la Edge Function:", error);

    return jsonResponse(
      {
        success: false,
        message: "Error interno del servidor",
      },
      500,
    );
  }
});