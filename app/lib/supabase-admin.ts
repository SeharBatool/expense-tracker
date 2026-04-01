import { createClient } from "@supabase/supabase-js";

// This client uses the service role key, bypassing RLS
// Use ONLY in server-side logic (e.g. Stripe webhooks)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !serviceRoleKey) {
    console.error("[Supabase Admin] Missing environment variables!");
} else {
    const isMalformed = serviceRoleKey.split(".").length !== 3;
    if (isMalformed) {
        console.error("[Supabase Admin] Webhook CRITICAL: The Service Role Key is malformed or truncated! It should have 3 segments separated by dots.");
    }
    console.log(`[Supabase Admin] Initializing with URL length: ${supabaseUrl.length}, Key length: ${serviceRoleKey.length}, Segments: ${serviceRoleKey.split(".").length}`);
}

export const supabaseAdmin = createClient(
    supabaseUrl || "",
    serviceRoleKey || ""
);
