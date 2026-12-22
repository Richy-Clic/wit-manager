const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const getEventDisplayName = (event) => {
  if (!event) return "Evento";

  if (event.type_event === "wedding") {
    return (
      [event.boyfriend, event.girlfriend].filter(Boolean).join(" & ") ||
      event.title_event ||
      "Evento"
    );
  }

  return event.host || event.title_event || "Evento";
};

export const getGuestInitials = (name = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const isGuestCheckedIn = (guest) =>
  Boolean(guest?.check_in || guest?.checked_in_at);

export const getGroupMembers = (guest, guests = []) => {
  if (!guest?.group_id) return guest ? [guest] : [];

  return guests.filter((item) => item.group_id === guest.group_id);
};

const extractQrParts = (raw) => {
  const text = String(raw || "").trim();
  if (!text) return [];

  try {
    const url = new URL(text);
    return url.pathname.split("/").filter(Boolean);
  } catch {
    return text.split("/").filter(Boolean);
  }
};

export const findGuestFromQr = (raw, guests = [], eventId) => {
  const parts = extractQrParts(raw);
  if (!parts.length) return { error: "Código QR vacío o ilegible." };

  const uuids = parts.filter((part) => UUID_RE.test(part));
  const guestId = uuids.find((id) => guests.some((guest) => guest.id === id));
  const token = uuids.find((id) =>
    guests.some(
      (guest) => guest.access_token === id || guest.ticket_token === id
    )
  );

  if (eventId && uuids.includes(eventId) === false && parts.length >= 2) {
    const qrEventId = uuids.find((id) => id !== guestId && id !== token);
    if (qrEventId && qrEventId !== eventId) {
      return { error: "Este código QR pertenece a otro evento." };
    }
  }

  const guest =
    guests.find((item) => item.id === guestId) ||
    guests.find(
      (item) => item.access_token === token || item.ticket_token === token
    );

  if (!guest) {
    return { error: "No se encontró un invitado para este código QR." };
  }

  if (
    token &&
    guest.access_token !== token &&
    guest.ticket_token !== token
  ) {
    return { error: "El código QR no coincide con este invitado." };
  }

  return { guest };
};

export const downloadCheckInReport = (event, guests = []) => {
  const header = [
    "Nombre",
    "Teléfono",
    "RSVP",
    "Check-in",
    "Hora de ingreso",
    "Mesa",
  ];

  const rows = guests.map((guest) => [
    guest.name || "",
    guest.phone || "",
    guest.attendance || "",
    isGuestCheckedIn(guest) ? "Sí" : "No",
    guest.checked_in_at
      ? new Date(guest.checked_in_at).toLocaleString("es-MX")
      : "",
    guest.table || "",
  ]);

  const csv = [header, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeTitle = (event?.title_event || "evento")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gi, "-")
    .replaceAll(/^-|-$/g, "");

  link.href = url;
  link.download = `check-in-${safeTitle || "evento"}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};
