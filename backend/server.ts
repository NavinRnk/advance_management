import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import sequelize from "./database/database";
import { User } from "./src/models/index_models";
import indexRouter from "./src/routes/index_route";

dotenv.config();

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map((url) => url.trim())
        : true
}));
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({ message: "Advance Management API is running." });
});

app.use("/api", indexRouter);

app.use((req, res) => {
    res.status(404).json({ message: "The requested route was not found." });
});

const seedUsers = async (): Promise<void> => {
    const users = [
        { name: "User A", subscription_active: true },
        { name: "User B", subscription_active: true }
    ];

    for (const userData of users) {
        const existingUser = await User.findOne({
            where: { name: userData.name }
        });

        if (!existingUser) {
            await User.create(userData);
        }
    }
};

const startServer = async (): Promise<void> => {
    try {
        await sequelize.authenticate();
        console.log("Database connected successfully.");

        await sequelize.sync({ alter: true });
        console.log("Database tables synchronized.");

        await seedUsers();

        const port = Number(process.env.PORT) || 8080;
        app.listen(port, "0.0.0.0", () => {
            console.log(`Server running on port ${port}.`);
        });
    } catch (error) {
        console.error("Server startup error:", error);
        process.exit(1);
    }
};

startServer();
