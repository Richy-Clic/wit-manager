
const parseMxPhone = (phone) => {
  if (!phone || typeof phone !== "string") return null;

  let cleaned = phone.replace(/\D/g, "");

  // Eliminar prefijos nacionales antiguos
  cleaned = cleaned.replace(/^(044|045)/, "");

  // Formato internacional antiguo: 521 + 10 dígitos
  if (/^521\d{10}$/.test(cleaned)) {
    return cleaned;
  }

  // Formato internacional: 52 + 10 dígitos
  if (/^52\d{10}$/.test(cleaned)) {
    return `521${cleaned.slice(2)}`;
  }

  // Formato nacional: 10 dígitos
  if (/^\d{10}$/.test(cleaned)) {
    return `521${cleaned}`;
  }

  return null;
};

export default parseMxPhone;
