import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null en modo local. Ver supabase/schema.sql para las tablas y el bucket `tickets`. */
export const supabase = url && key ? createClient(url, key) : null;
export const isCloud = !!supabase;

/** Sube un ticket al bucket `tickets` y devuelve su URL pública (sólo modo nube). */
export async function uploadReceipt(blob: Blob, name: string) {
  if (!supabase) return null;
  const path = `${Date.now()}-${name}.jpg`;
  const { error } = await supabase.storage.from("tickets").upload(path, blob, { contentType: "image/jpeg" });
  if (error) return null;
  return supabase.storage.from("tickets").getPublicUrl(path).data.publicUrl;
}
