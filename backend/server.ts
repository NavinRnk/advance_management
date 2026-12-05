import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import sequelize from "./database/database";

import User from "./src/models/user_model";
import Deposit from "./src/models/deposit_model";
import Advance from "./src/models/advance_model";

import advanceRouter from "./src/routes/advance_route";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Advance Management API is running");
});

app.use(advanceRouter);

// Insert sample data
const seedData = async () => {
    let user = await User.findOne({
        where:{
            id:1
        }
    });

    if (!user) {
        user = await User.create({
            id: 1,
            name: "John",
            subscription_active: true,
        });
    }

    const depositCount = await Deposit.count({
        where: {
            user_id: user.id,
        },
    });

    if (depositCount === 0) {
        await Deposit.bulkCreate([
            {
                user_id: user.id,
                deposit_date: "2026-10-31",
                description: "ACME PAYROLL",
                amount: 1850,
            },
            {
                user_id: user.id,
                deposit_date: "2026-11-14",
                description: "ACME PAYROLL",
                amount: 1850,
            },
            {
                user_id: user.id,
                deposit_date: "2026-11-20",
                description: "ZELLE",
                amount: 200,
            },
            {
                user_id: user.id,
                deposit_date: "2026-11-28",
                description: "ACME PAYROLL",
                amount: 1850,
            },
        ]);

        console.log("Sample deposits inserted");
    }
};

const startServer = async () => {
    try {
        await sequelize.authenticate();

        console.log("Database connected successfully");

        await sequelize.sync();

        console.log("Database tables synchronized");

        await seedData();

        const PORT = process.env.PORT || 8080;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.log("Server startup error:", error);
    }
};

startServer();