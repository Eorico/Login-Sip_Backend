import { GeminiAIService } from "./gemini.services";
import { CoffeeData, ConversationHistory, Recommendation } from "../../interfaces/interfaces";
import axios from "axios";

// ---- Coffee AI Service ----
export class CoffeeAISipService {
    private dataCoffee: Record<string, CoffeeData>;
    private followUps: string[];
    private greetings: string[];
    private emotionMap: Record<string, string>;
    private storeKeywords: string[];
    private endConversationKeywords: string[];
    private geminiService: GeminiAIService;

    private storeInfo = {
        name: "Login Sip & Connect",
        location: "Blk 5G Lot 2 Main Drive, Jade Heights, Tunasan, Muntinlupa City",
        started: "july 19, 2024",
        googleMapsLink: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3864.218030884296!2d121.04742617597317!3d14.414591186050037!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3397d038a809d5f1%3A0xaaceb8f981e94f0f!2sBlk%205G%2C%202%20Main%20Ave%2C%20Muntinlupa%2C%20Metro%20Manila!5e0!3m2!1sen!2sph!4v1768974914010!5m2!1sen!2sph",
        faceBookLink: "https://www.facebook.com/share/16V8wBcRpz/"
    }

    constructor(geminiService: GeminiAIService) {
        this.dataCoffee = require("../data/dataCoffee.json");
        this.followUps = require("../data/followUpMessages.json");
        this.greetings = require("../data/greetings.json");
        this.geminiService = geminiService;

        this.emotionMap = {
            happy: "happy",
            joy: "happy",
            sad: "sad",
            angry: "stressed",
            anger: "stressed",
            stressed: "stressed",
            tired: "tired",
            fatigue: "tired",
            fear: "fear",
            calm: "calm",
            surprised: "surprised",
            proud: "proud",
            disappointed: "disappointed",
            balance_mood: "balance mood"
        };

        this.storeKeywords = [
            "coffee", "drink", "cafe", "latter", "mocha",
            "expresso", "frappe", "snack", "food", "menu",
            "tired", "happy", "sad", "stressed", "work", "study",
            "energy"
        ];

        this.endConversationKeywords = [
            "thanks", "thank you", "ty", "thx",
            "bye", "goodbye", "see you",
            "ok thanks", "alright thanks", "that's all",
            "no thanks", "nothing else"
        ];
    }

    private getRandomItem<T>(arr: T[]): T {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    private getRandomGreetings(): string {
        return this.getRandomItem(this.greetings);
    }

    private getFollowUpMessage(): string {
        return this.getRandomItem(this.followUps);
    }

    private isMessageRelated(text: string): boolean {
        const lowerText = text.toLowerCase();
        return this.storeKeywords.some(word => lowerText.includes(word));
    }

    private isEndConversation(text: string): boolean {
        const lowerText = text.toLowerCase();
        return this.endConversationKeywords.some(word => lowerText.includes(word));
    }

    private async getEmotion(text: string): Promise<{ emotion: string; confidence: number }> {
        try {
            const res = await axios.post("http://127.0.0.1:8000/predict_emotions", { text });
            const rawEmotion = res.data.emotion?.toLowerCase().trim();
            const confidence = res.data.confidence || 0;
            const emotion = this.emotionMap[rawEmotion] || "balance mood";
            return { emotion, confidence };
        } catch (err) {
            console.error("Failed to get emotion from ML API", err);
            return { emotion: "balance mood", confidence: 0 };
        }
    }

    private checkStoreInfoRequest(text: string): boolean {
        const lowerText = text.toLowerCase();
        const storeKeywords = [
            "where", "location", "address", "near", "nearest", "branch", "located", "where at", "city"
        ]
        return storeKeywords.some(word => lowerText.includes(word));
    }

    public async handleMessage(text: string, history: ConversationHistory[]): Promise<{
        emotion: string;
        aiText: string;
        recommendations: Recommendation[];
        followUps: string | null;
        history: ConversationHistory[];
    }> {
        console.log("TEXT VALUE:", text);

        if (!text || text.trim() === "") {
            const aiText = this.getRandomGreetings();
            return { emotion: "balance mood", aiText, recommendations: [], followUps: null, history };
        }

        if (this.isEndConversation(text)) {
            const aiText = "Thank you for chatting with us ☕ Don’t hesitate to ask anytime!";
            history.push({ user: text, bot: aiText });
            return { emotion: "balance mood", aiText, recommendations: [], followUps: null, history };
        }

        if (this.checkStoreInfoRequest(text)) {
            const aiText = `
            📍 ${this.storeInfo.name} is located at: 
            ${this.storeInfo.location} (Started: ${this.storeInfo.started})
            \n Google Maps: ${this.storeInfo.googleMapsLink}
            \n Facebook Page: ${this.storeInfo.faceBookLink}
            `;

            const followUpMessage = this.getFollowUpMessage();

            history.push({ user: text, bot: aiText });
            history.push({ user: text, bot: followUpMessage });

            return { 
                emotion: "balance mood",
                aiText,
                recommendations: [],
                followUps: followUpMessage,
                history
             }
        }

        const { emotion, confidence } = await this.getEmotion(text);
        const aiData = this.dataCoffee[emotion];
        const isRelated = this.isMessageRelated(text);

        const randomMessages = Array.isArray(aiData?.messages) ? this.getRandomItem(aiData.messages) : "";
        const followUpMessage = this.getFollowUpMessage();

        let aiText = "";

        if (confidence >= 0.4) {
            aiText = `I detect you're feeling ${emotion}. ${randomMessages}`;
        } else if (confidence >= 0.2) {
            aiText = `Hmm, I think you might be feeling ${emotion}. ${randomMessages}`;
        } else {
            if (!isRelated) {
                aiText = "This message is not available and not related to the store AI service.";
            } else {
                aiText = await this.geminiService.getFallbackResponse(text);
            }
        }

        // Randomize recommendations
        const recommendations = aiData?.recommendations || [];
        const shuffled = recommendations.sort(() => 0.5 - Math.random());
        const topRecommendations = shuffled.slice(0, 3);

        // Add to history
        history.push({ user: text, bot: aiText });
        if (topRecommendations.length) {
            history.push({ user: text, bot: topRecommendations.map(r => `${r.name} - ${r.reason}`).join("\n") });
        }

        history.push({ user: text, bot: followUpMessage });

        return {
            emotion,
            aiText,
            recommendations: topRecommendations,
            followUps: followUpMessage,
            history
        };
    }
}
