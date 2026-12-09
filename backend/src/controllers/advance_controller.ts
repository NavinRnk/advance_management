import { Request, Response } from "express";
import { Op } from "sequelize";
import sequelize from "../../database/database";
import User from "../models/user_model";
import Advance from "../models/advance_model";
import { calculateLimit } from "../services/payroll_service";

const outstandingStatuses = ["REQUESTED", "DISBURSED", "REPAYMENT_FAILED"];

const getUserId = (value: string): number | null => {
  const userId = Number(value);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
};

// Checks the user's current available advance limit.
export const getAdvanceLimit = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = getUserId(req.params.id);

    if (!userId) {
      res.status(400).json({ message: "Please select a valid user." });
      return;
    }

    const user = await User.findByPk(userId);

    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    if (!user.subscription_active) {
      res.status(200).json({
        availableLimit: 0,
        earnedSoFar: 0,
        payroll: null,
        reasonCode: "SUBSCRIPTION_INACTIVE",
        reason:
          "Your subscription is inactive. Please contact support for help.",
      });
      return;
    }

    const outstandingAdvance = await Advance.findOne({
      where: {
        user_id: userId,
        status: { [Op.in]: outstandingStatuses },
      },
      order: [["created_at", "DESC"]],
    });

    if (outstandingAdvance) {
      const repaymentFailed = outstandingAdvance.status === "REPAYMENT_FAILED";

      res.status(200).json({
        availableLimit: 0,
        earnedSoFar: 0,
        payroll: null,
        reasonCode: repaymentFailed
          ? "REPAYMENT_NEEDS_RESOLUTION"
          : "ADVANCE_ALREADY_OUTSTANDING",
        reason: repaymentFailed
          ? "Your previous repayment needs to be completed before requesting another advance."
          : "You already have an advance in progress.",
      });
      return;
    }

    const limitDetails = await calculateLimit(userId);
    res.status(200).json(limitDetails);
  } catch (error) {
    console.error("Get advance limit error:", error);
    res.status(500).json({
      message: "Unable to calculate the advance limit. Please try again.",
    });
  }
};

// Creates a new advance request after checking the user's eligibility.
export const requestAdvance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let transaction;

  try {
    const userId = getUserId(req.params.id);
    const amount = Number(req.body.amount);

    if (!userId) {
      res.status(400).json({ message: "Please select a valid user." });
      return;
    }

    if (
      req.body.amount === undefined ||
      req.body.amount === null ||
      req.body.amount === "" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      res.status(400).json({ message: "Enter an amount greater than $0.00." });
      return;
    }

    const roundedAmount = Math.round((amount + Number.EPSILON) * 100) / 100;

    if (Math.abs(roundedAmount - amount) > 0.000001) {
      res.status(400).json({
        message: "Enter an amount with no more than two decimal places.",
      });
      return;
    }

    transaction = await sequelize.transaction();

    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!user) {
      await transaction.rollback();
      res.status(404).json({ message: "User not found." });
      return;
    }

    if (!user.subscription_active) {
      await transaction.rollback();
      res.status(400).json({
        message:
          "Your subscription is inactive. Please contact support for help.",
      });
      return;
    }

    const existingAdvance = await Advance.findOne({
      where: {
        user_id: userId,
        status: { [Op.in]: outstandingStatuses },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (existingAdvance) {
      await transaction.rollback();
      res.status(400).json({
        message:
          existingAdvance.status === "REPAYMENT_FAILED"
            ? "Your previous repayment needs to be completed before requesting another advance."
            : "You already have an advance in progress.",
      });
      return;
    }

    const limitDetails = await calculateLimit(userId);

    if (limitDetails.availableLimit <= 0) {
      await transaction.rollback();
      res.status(400).json({
        message:
          limitDetails.reason ||
          "There is no available advance amount right now.",
      });
      return;
    }

    if (roundedAmount > limitDetails.availableLimit) {
      await transaction.rollback();
      res.status(400).json({
        message: `The requested amount cannot be more than $${limitDetails.availableLimit.toFixed(2)}.`,
      });
      return;
    }

    if (!limitDetails.payroll) {
      await transaction.rollback();
      res
        .status(400)
        .json({ message: "A regular payroll could not be identified." });
      return;
    }

    const advance = await Advance.create(
      {
        user_id: userId,
        amount: roundedAmount.toFixed(2),
        status: "REQUESTED",
        repayment_date: limitDetails.payroll.nextPayday,
        created_at: new Date(),
      },
      { transaction },
    );

    await transaction.commit();

    res.status(201).json({
      message: "Your advance request was submitted successfully.",
      data: advance,
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Transaction rollback error:", rollbackError);
      }
    }

    console.error("Request advance error:", error);
    res.status(500).json({
      message: "Unable to submit the advance request. Please try again.",
    });
  }
};

// Returns the user's advance history, newest request first.
export const getAdvanceHistory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = getUserId(req.params.id);

    if (!userId) {
      res.status(400).json({ message: "Please select a valid user." });
      return;
    }

    const user = await User.findByPk(userId);

    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    const advances = await Advance.findAll({
      where: { user_id: userId },
      order: [["created_at", "DESC"]],
    });

    res.status(200).json({ data: advances });
  } catch (error) {
    console.error("Get advance history error:", error);
    res
      .status(500)
      .json({ message: "Unable to load advance history. Please try again." });
  }
};

// Updates an advance after the bank repayment simulator returns a result.
export const updateRepaymentResult = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let transaction;

  try {
    const advanceId = Number(req.params.id);
    const result = String(req.body.result || "").toUpperCase();

    if (!Number.isInteger(advanceId) || advanceId <= 0) {
      res.status(400).json({ message: "Please provide a valid advance ID." });
      return;
    }

    if (result !== "SUCCESS" && result !== "FAILED") {
      res.status(400).json({ message: "Result must be SUCCESS or FAILED." });
      return;
    }

    transaction = await sequelize.transaction();

    const advance = await Advance.findByPk(advanceId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!advance) {
      await transaction.rollback();
      res.status(404).json({ message: "Advance not found." });
      return;
    }

    if (advance.status === "REPAID") {
      await transaction.commit();
      res.status(200).json({
        message: "This advance is already marked as repaid.",
        data: advance,
        changed: false,
      });
      return;
    }

    if (advance.status === "REPAYMENT_FAILED" && result === "FAILED") {
      console.log("bbbbbbbbbbbb")
      await transaction.commit();
      res.status(200).json({
        message: "This repayment result has already been recorded.",
        data: advance,
        changed: false,
      });
      return;
    }

    console.log("aaaaaaaaaaaaaaa")
    advance.status = result === "SUCCESS" ? "REPAID" : "REPAYMENT_FAILED";
    await advance.save({ transaction });
    await transaction.commit();

    res.status(200).json({
      message:
        result === "SUCCESS"
          ? "Repayment completed successfully."
          : "Repayment was not completed. Resolve this advance before requesting another.",
      data: advance,
      changed: true,
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Transaction rollback error:", rollbackError);
      }
    }

    console.error("Update repayment result error:", error);
    res.status(500).json({
      message: "Unable to update the repayment result. Please try again.",
    });
  }
};
