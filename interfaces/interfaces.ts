export interface Recommendation {
    name: string;
    reason: string;
}

export interface CoffeeData {
    messages: string[];
    recommendations: Recommendation[];
}

export interface ConversationHistory {
    user: string;
    bot: string;
}