import { hasActiveAI } from "../../lib/subscription";
import { supabase } from "../../lib/supabase";

export async function POST(req: Request) {

    const { userId } = await req.json();

    const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

    if (!hasActiveAI(profile)) {

        return Response.json({
            error: "AI assistant subscription required"
        }, { status: 403 });

    }

    // AI logic here

}