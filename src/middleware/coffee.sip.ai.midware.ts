import dotenv from "dotenv";
import 'dotenv/config';

dotenv.config();

const API_KEY = process.env.COFFEE_SIP_API_KEY;

export function apiKeyMiddleWare(req: any, res: any, next: any) {
    const apiKey = req.headers["x-api-key"];
    if (!apiKey || apiKey !== API_KEY) {
        return res.status(401).json({ error: "Unauthorized: Invalid API KEY" })
    }

    next();
};
