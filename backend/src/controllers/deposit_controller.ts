import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import sequelize from "../../database/database";
import User from "../models/user_model";
import Deposit from "../models/deposit_model";
import { isValidDate } from "../services/date_service";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

// Handles file upload errors before the CSV controller runs.
export const uploadCsv = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      const message =
        error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
          ? "The CSV file must be smaller than 5 MB."
          : "Unable to upload this file. Please choose a valid CSV file.";

      res.status(400).json({ message });
      return;
    }

    next();
  });
};

interface ImportIssue {
  row: number;
  reason: string;
}

// Reads the uploaded CSV and saves valid, non-duplicate bank transactions.
export const uploadDeposits = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let transaction;

  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({ message: "Please select a valid user." });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: "Please choose a CSV file to upload." });
      return;
    }

    const user = await User.findByPk(userId);

    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    const rows = parse(req.file.buffer, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true,
    }) as string[][];

    if (rows.length < 2) {
      res
        .status(400)
        .json({ message: "The CSV file does not contain any transactions." });
      return;
    }

    const headers = rows[0].map((header) =>
      String(header).trim().toLowerCase(),
    );
    
    const dateIndex = headers.indexOf("date");
    const descriptionIndex = headers.indexOf("description");
    const amountIndex = headers.indexOf("amount");

    if (dateIndex === -1 || descriptionIndex === -1 || amountIndex === -1) {
      res.status(400).json({
        message: "CSV must contain date, description and amount columns.",
      });
      return;
    }

    transaction = await sequelize.transaction();

    let imported = 0;
    const issues: ImportIssue[] = [];

    for (let index = 1; index < rows.length; index += 1) {
      const row = rows[index];
      const rowNumber = index + 1;

      const date = String(row[dateIndex] || "").trim();
      const description = String(row[descriptionIndex] || "").trim();
      const amountText = String(row[amountIndex] || "").trim();
      const amount = Number(amountText);

      if (!isValidDate(date)) {
        issues.push({ row: rowNumber, reason: "invalid date" });
        continue;
      }

      if (!amountText || !Number.isFinite(amount) || amount <= 0) {
        issues.push({ row: rowNumber, reason: "invalid amount" });
        continue;
      }

      if (!description) {
        issues.push({ row: rowNumber, reason: "missing description" });
        continue;
      }

      const existingDeposit = await Deposit.findOne({
        where: {
          user_id: userId,
          deposit_date: date,
          description,
          amount: amount.toFixed(2),
        },
        transaction,
      });

      if (existingDeposit) {
        issues.push({ row: rowNumber, reason: "duplicate transaction" });
        continue;
      }

      await Deposit.create(
        {
          user_id: userId,
          deposit_date: date,
          description,
          amount: amount.toFixed(2),
        },
        { transaction },
      );

      imported += 1;
    }

    await transaction.commit();

    const issueSummary = issues
      .map((issue) => `row ${issue.row}: ${issue.reason}`)
      .join("; ");

    const message =
      `${imported} imported, ${issues.length} skipped` +
      (issueSummary ? ` (${issueSummary})` : "");

    res.status(200).json({
      message,
      imported,
      skipped: issues.length,
      issues,
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Transaction rollback error:", rollbackError);
      }
    }

    console.error("Upload deposits error:", error);
    res
      .status(500)
      .json({ message: "Unable to import the CSV file. Please try again." });
  }
};
