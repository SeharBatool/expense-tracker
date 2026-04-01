import { supabaseAdmin } from "../../../lib/supabase-admin";
import { revalidatePath } from "next/cache";

export async function POST(req: Request) {
    try {
        const { sessionId, userId } = await req.json();

        if (!sessionId || !userId) {
            return Response.json({ error: "Session ID and User ID are required" }, { status: 400 });
        }

        console.log(`[API Delete] Attempting to delete session ${sessionId} for user ${userId}`);

        // 1. Delete transactions first (Foreign Key requirement)
        const { error: tError, count: tCount } = await supabaseAdmin
            .from("voice_transactions")
            .delete({ count: 'exact' })
            .eq("session_id", sessionId)
            .eq("user_id", userId);

        if (tError) {
            console.error("[API Delete] Transaction error:", tError);
            return Response.json({ error: tError.message }, { status: 500 });
        }

        // 2. Delete the session
        const { error: sError, count: sCount } = await supabaseAdmin
            .from("voice_sessions")
            .delete({ count: 'exact' })
            .eq("id", sessionId)
            .eq("user_id", userId);

        if (sError) {
            console.error("[API Delete] Session error:", sError);
            return Response.json({ error: sError.message }, { status: 500 });
        }

        console.log(`[API Delete] Result - Transactions: ${tCount}, Sessions: ${sCount}`);
        
        if (sCount === 0) {
            console.warn(`[API Delete] No session found with ID ${sessionId} for user ${userId}`);
        }

        // Revalidate the history page to clear any Next.js cache
        revalidatePath("/voice-assistant/history");

        return Response.json({ 
            success: true, 
            deleted: sCount !== null && sCount > 0,
            transactionCount: tCount,
            sessionCount: sCount
        });

    } catch (error: any) {
        console.error("[API Delete] Server error:", error);
        return Response.json({ error: "Internal server error" }, { status: 500 });
    }
}
