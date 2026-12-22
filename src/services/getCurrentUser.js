import supabase from "../lib/supabaseClient";

export async function getCurrentUser() {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;

  if (!user) {
    throw new Error("No hay usuario logueado, por favor inicia sesión.");
  }

  return user;
}
