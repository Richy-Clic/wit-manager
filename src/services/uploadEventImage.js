import supabase from "../lib/supabaseClient";
import { logger } from "../lib/logger.js";

export const uploadEventImage = async ({
  file,
  eventId,
  type
}) => {
  if (!file) throw new Error("File is required");

  const fileExt = file.name.split(".").pop()?.toLowerCase();

  if (!["png", "jpg", "jpeg", "webp"].includes(fileExt)) {
    throw new Error("Tipo de archivo no permitido. Solo se permiten PNG, JPG, JPEG y WEBP.");
  }

  const fileName =
    type === "header"
      ? `header.${fileExt}`
      : `${crypto.randomUUID()}.${fileExt}`;

  const path =
    type === "header"
      ? `${eventId}/${fileName}`
      : `${eventId}/gallery/${fileName}`;

  try {
    // 🔥 1. Upload (overwrite safe)
    const { error: uploadError } = await supabase.storage
      .from("events")
      .upload(path, file, { upsert: true });

    if (uploadError) throw uploadError;

    // 🔥 2. URL (cache busting)
    const { data } = supabase.storage
      .from("events")
      .getPublicUrl(path);

    const publicUrl = data.publicUrl;

    // 🔥 3. DB
    if (type === "header") {
      const {
        data: existing,
        error: selectError
      } = await supabase
        .from("event_photos")
        .select("id")
        .eq("event_id", eventId)
        .eq("type", "header")
        .maybeSingle();

      if (selectError) throw selectError;

      if (existing) {
        const { error: updateError } = await supabase
          .from("event_photos")
          .update({ url: publicUrl })
          .eq("id", existing.id)
          .select();
          
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("event_photos")
          .insert({
            event_id: eventId,
            type,
            url: publicUrl,
            path: path
          });

        if (insertError) throw insertError;
      }
    } else {
      const { error: insertError } = await supabase
        .from("event_photos")
        .insert({
          event_id: eventId,
          type,
          url: publicUrl,
          path: path
        });

      if (insertError) throw insertError;
    }

    return publicUrl;

  } catch (error) {
    logger.error("uploadEventImage failed:", error);

    // 🔥 rollback storage si falla DB
    await supabase.storage.from("events").remove([path]);

    throw error;
  }
};