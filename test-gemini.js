const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini() {
    const apiKey = process.env.GEMINI_API_KEY;
    console.log("Testing connection to Gemini API with model: gemini-2.5-flash...");
    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const result = await model.generateContent("What is 5+5?");
        console.log("\n✅ SUCCESS! Connection established. Response:", result.response.text().trim());
    } catch (err) {
        console.log("\n❌ FAILED! Error from Google Generative AI:", err.message);
    }
}

testGemini();
