import { Request, Response } from "express";
import { Op } from "sequelize";
import User from "../models/user_model";

// Returns the users available in the assessment.
export const getUsers = async (req: Request, res: Response): Promise<void> => {
    try {
        const users = await User.findAll({
            attributes: ["id", "name", "subscription_active"],
            order: [["id", "ASC"]]
        });
        res.status(200).json({ data: users });
    } catch (error) {
        console.error("Get users error:", error);
        res.status(500).json({ message: "Unable to load users. Please try again." });
    }
};

// Returns one user by ID.
// export const getUserById = async (req: Request, res: Response): Promise<void> => {
//     try {
//         const userId = Number(req.params.id);

//         if (!Number.isInteger(userId) || userId <= 0) {
//             res.status(400).json({ message: "Please select a valid user." });
//             return;
//         }

//         const user = await User.findByPk(userId);

//         if (!user) {
//             res.status(404).json({ message: "User not found." });
//             return;
//         }

//         res.status(200).json({ data: user });
//     } catch (error) {
//         console.error("Get user error:", error);
//         res.status(500).json({ message: "Unable to load user details. Please try again." });
//     }
// };
