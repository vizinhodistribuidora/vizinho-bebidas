import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export const supabase = createClient<Database>(
  "https://uyqmvflniavfokgsjllb.supabase.co",
  "sb_publishable_w7JjfYnoFNtDsPnjon-Zgg_xb7rsCtZ",
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
);
