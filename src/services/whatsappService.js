
import supabase from "../lib/supabaseClient";
import parseMxPhone from "../utils/parserMxPhone";
import { logger } from "../lib/logger.js";

export async function sendWhatsAppInvite({
  guest,
  eventId,
  templateName,
}) {
  if (!guest.phone) {
    throw new Error("NO_PHONE");
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  if (!session?.access_token) {
    throw new Error("NO_SESSION");
  }

  const inviteUrl = `${eventId}/${guest.id}/${guest.access_token}`;
  const phoneFormatted = parseMxPhone(guest.phone);

  if (!phoneFormatted) {
    throw new Error("INVALID_PHONE");
  }

  const payload = {
    phone: phoneFormatted,
    templateName,
    params: [
      guest.name,
      inviteUrl,
    ],
  };

  const { data, error } = await supabase.functions.invoke(
    "send-whatsapp",
    {
      body: payload,
    }
  );

  if (error) {
    logger.error("Error invoking send-whatsapp:", error);

    let details = null;

    try {
      details = await error.context?.json();
    } catch {
      // La respuesta no contiene JSON legible.
    }

    throw new Error(
      details?.message ||
      details?.error ||
      error.message ||
      "SEND_ERROR"
    );
  }

  return data;
}
