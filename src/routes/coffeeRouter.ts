import { Router } from "express";

import { GeminiAIService } from "../services/gemini.services";
import { CoffeeAISipService } from "../services/coffee.sip.services";

const router = Router();
const geminiService = new GeminiAIService();
const aiService = new CoffeeAISipService(geminiService);

router.post("/recommended", async (req, res) => {
    const { text, history = [] } = req.body;

    try {
        const response = await aiService.handleMessage(text, history);
        res.json(response);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to process message" });
    }
});

export default router;
