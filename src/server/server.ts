import express from "express";
import bodyParser from "body-parser";
import coffeeRoutes from '../routes/coffeeRouter' 
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use("/api", coffeeRoutes);

const port = 3000;
app.listen(port,  "0.0.0.0", () => console.log(`Coffee API running at http://localhost:${port}`));