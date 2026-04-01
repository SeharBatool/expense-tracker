import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY || "");

export async function POST(req: Request) {
    try {
        if (!API_KEY) {
            return Response.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
        }

        const { text, userId } = await req.json();

        if (!text) {
            return Response.json({ error: "No text provided" }, { status: 400 });
        }

        // --- Subscription Security Check ---
        if (!userId) {
            return Response.json({ error: "User ID required for AI access" }, { status: 401 });
        }

        const { data: profile } = await (await import("../../lib/supabase")).supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .single();

        const { hasActiveAI } = await import("../../lib/subscription");
        if (!hasActiveAI(profile)) {
            return Response.json({ error: "Spender AI Pro subscription required" }, { status: 403 });
        }
        // -----------------------------------

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
            Analyze this financial statement (Urdu/English/Roman Urdu): "${text}"
            
            Extract all income and expenses. Be highly precise.
            Return ONLY a JSON object with the following structure:
            {
              "income": [{"amount": number, "category": "AI Category", "title": "Original Spoken Title"}],
              "expenses": [{"amount": number, "category": "AI Category", "title": "Original Spoken Title"}],
              "assistantMessage": "A friendly, conversational, and natural AI assistant response acting as a financial advisor. Calculate EXACT totals and remaining balances if they are asked or implied. State the mathematical breakdown clearly including total expenses, total income, and final remaining balance. The response MUST be in the exact same language/script the user used (e.g., Roman Urdu, Urdu script, or English). If they talk in Roman Urdu, reply in Roman Urdu styling like 'Bhai, seedha sa hisab hai...' etc."
            }
            
            Rules:
            - Keep the title of the item in the EXACT language the user spoke in (e.g., Urdu, Roman Urdu, or English). DO NOT translate the item name to English.
            - If the user asks about remaining balances or totals, you MUST calculate the exact math based on the extracted numbers and explicitly state the total expenses, total income, and final remaining balance in the assistantMessage.
            - Categorize dynamically based on intent.
            - If nothing found, return empty arrays.
            - No markdown formatting.
        `;

        const result = await model.generateContent(prompt);
        let content = result.response.text();

        // Clean markdown backticks if present
        content = content.replace(/```json/g, "").replace(/```/g, "").trim();

        return Response.json({ result: content });

    } catch (error: any) {
        console.error("AI Error:", error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}
