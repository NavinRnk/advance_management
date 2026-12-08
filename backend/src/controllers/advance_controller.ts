import { Request, Response } from "express";
import User from "../models/user_model";
import Deposit from "../models/deposit_model";
import Advance from "../models/advance_model";

// Calculate available advance limit
const calculateAdvanceLimit = async (userId: number) => {

    const user = await User.findByPk(userId);

    if (!user) {
        return { availableLimit: 0, message: "User not found" };
    }

    if (!user.subscription_active) {
        return { availableLimit: 0, message: "Subscription inactive" };
    }

    const advances = await Advance.findAll({
        where: { user_id: userId }
    });

    const blockedAdvance = advances.some(
        (advance) =>
            advance.status === "REQUESTED" ||
            advance.status === "DISBURSED" ||
            advance.status === "REPAYMENT_FAILED"
    );

    if (blockedAdvance) {
        return { availableLimit: 0, message: "Existing advance must be cleared" };
    }

    const payrollDeposits = await Deposit.findAll({
        where: {
            user_id: userId,
            description: "ACME PAYROLL"
        },
        order: [["deposit_date", "DESC"]]
    });

    if (payrollDeposits.length < 2) {
    return {
        availableLimit: 0,
        message: "Minimum two payroll deposits required"
    };
}

    // Check whether payroll deposits follow a 14-day cycle
    // if (payrollDeposits.length >= 2) {

        for (let i = 0; i < payrollDeposits.length - 1; i++) {

            const currentDate = new Date(
                payrollDeposits[i].deposit_date + "T00:00:00Z"
            );

            const previousDate = new Date(
                payrollDeposits[i + 1].deposit_date + "T00:00:00Z"
            );

            const difference = Math.round(
                (currentDate.getTime() - previousDate.getTime()) /
                (1000 * 60 * 60 * 24)
            );

            if (difference !== 14) {
                return {
                    availableLimit: 0,
                    message: "Payroll is not following a 14-day cycle"
                };
            }
        }
    // }

    const lastPayroll = payrollDeposits[0];

    const lastPayday = new Date(
        lastPayroll.deposit_date + "T00:00:00Z"
    );

    const today = new Date();

    const todayDate = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const paydayDate = Date.UTC(
        lastPayday.getUTCFullYear(),
        lastPayday.getUTCMonth(),
        lastPayday.getUTCDate()
    );

    const daysSincePayday = Math.max(
        0,
        Math.floor((todayDate - paydayDate) / (1000 * 60 * 60 * 24))
    );

    const payAmount = Number(lastPayroll.amount);

    const earnedSoFar = payAmount * (daysSincePayday / 14);

    const availableLimit = Math.min(earnedSoFar * 0.5, 500);

    console.log(payAmount,"Pay")
    console.log(daysSincePayday,"daysSincePayday")
    console.log(earnedSoFar,"earnedSoFar")
    console.log(availableLimit,"availableLimit")

    return {
        availableLimit: Number(availableLimit.toFixed(2)),
        earnedSoFar: Number(earnedSoFar.toFixed(2)),
        payAmount,
        daysSincePayday,
        lastPayday: lastPayroll.deposit_date,
        message: "Advance limit calculated successfully"
    };
};

// GET available advance limit
export const getAdvanceLimit = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = Number(req.params.id);

        if (!userId) {
            res.status(400).json({
                message: "Invalid user ID",
            });
            return;
        }

        const result = await calculateAdvanceLimit(userId);

        if (result.message === "User not found") {
            res.status(404).json(result);
            return;
        }

         res.status(200).json(result);
         return
    } catch (error) {
        console.log("Get advance limit error:", error);

        res.status(500).json({
            message: "Unable to get advance limit",
        });
        return
    }
};

// POST request advance
export const requestAdvance = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = Number(req.params.id);
        const amount = Number(req.body.amount);

        if (!userId) {
            res.status(400).json({
                message: "Invalid user ID",
            });
            return;
        }

        if (!req.body.amount || !Number.isFinite(amount) || amount <= 0) {
            res.status(400).json({
                message: "Please enter a valid amount",
            });
            return;
        }

        const result = await calculateAdvanceLimit(userId);

        if (result.message === "User not found") {
            res.status(404).json(result);
            return;
        }

        if (result.availableLimit === 0) {
            res.status(400).json({
                message: result.message,
            });
            return;
        }

        if (amount > result.availableLimit) {
            res.status(400).json({
                message: `Amount cannot be greater than $${result.availableLimit}`,
            });
            return;
        }

        const advance = await Advance.create({
            user_id: userId,
            amount: amount,
            status: "REQUESTED",
        });

        res.status(201).json({
            message: "Advance requested successfully",
            data: advance,
        });
        return
    } catch (error) {
        console.log("Request advance error:", error);

        res.status(500).json({
            message: "Unable to request advance",
        });
        return
    }
};

// GET advance history
export const getAdvanceHistory = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = Number(req.params.id);

        if (!userId) {
            res.status(400).json({
                message: "Invalid user ID",
            });
            return;
        }

        const user = await User.findByPk(userId);

        if (!user) {
            res.status(404).json({
                message: "User not found",
            });
            return;
        }

        const advances = await Advance.findAll({
            where: {
                user_id: userId,
            },
            order: [["created_at", "DESC"]],
        });

        res.status(200).json({
            message: "Advance history fetched successfully",
            data: advances,
        });
        return
    } catch (error) {
        console.log("Get advance history error:", error);

        res.status(500).json({
            message: "Unable to get advance history",
        });
        return
    }
};


