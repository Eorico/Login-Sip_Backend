import axios from "axios";

// ---- Gemini AI Service ----
export class GeminiAIService {
    private apiUrl: string = "https://api.gemini.ai/v1/models/free";

    public async getFallbackResponse(text: string): Promise<string> {
        try {
            const res = await axios.post(this.apiUrl, { inputs: text });
            return res.data[0]?.generated_text || "I sense something's going on.";
        } catch (err) {
            console.warn("Gemini AI unavailable, using fallback");
            return "I sense something's going on.";
        }
    }
}