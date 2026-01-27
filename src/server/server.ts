import express from "express";
import bodyParser from "body-parser";
import coffeeRoutes from '../routes/coffeeRouter' 
import { apiKeyMiddleWare } from "../middleware/coffee.sip.ai.midware";

const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.get("/", (req, res) => {
    res.json({
        status: "CoffeeSip API is running!",
        message: "Use /api for API routes",
        available_routes: [
            { path: "/api/recommended", method: "POST", description: "Get AI response on user text" }
        ]
    })
})

app.use("/api", apiKeyMiddleWare, coffeeRoutes);

const port = 3000;
app.listen(port,  "0.0.0.0", () => console.log(`CoffeeSip API running at http://localhost:${port}`));