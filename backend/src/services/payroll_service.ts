import { Op } from "sequelize";
import Deposit from "../models/deposit_model";
import { addDays, daysBetween, getTodayDate } from "./date_service";

export interface PayrollDetails {
  employer: string;
  frequencyDays: 7 | 14;
  averagePay: number;
  lastPayday: string;
  nextPayday: string;
}

export interface LimitDetails {
  availableLimit: number;
  earnedSoFar: number;
  payroll: PayrollDetails | null;
  reasonCode: string | null;
  reason: string | null;
}

const frequencies: Array<7 | 14> = [7, 14];

// Finds a regular weekly or biweekly payroll from the user's deposits.
const findPayroll = async (userId: number): Promise<PayrollDetails | null> => {
  const deposits = await Deposit.findAll({
    where: {
      user_id: userId,
      amount: { [Op.gt]: 0 },
    },
    order: [["deposit_date", "ASC"]],
  });

  const groupedDeposits = new Map<
    string,
    Array<{ date: string; amount: number }>
  >();

  deposits.forEach((deposit) => {
    const description = deposit.description.trim();
    const items = groupedDeposits.get(description) || [];

    items.push({
      date: deposit.deposit_date,
      amount: Number(deposit.amount),
    });

    groupedDeposits.set(description, items);
  });

  const matches: Array<PayrollDetails & { count: number }> = [];

  groupedDeposits.forEach((items, description) => {
    if (items.length < 3) {
      return;
    }

    for (const frequency of frequencies) {
      const isRegular = items.slice(1).every((item, index) => {
        const gap = daysBetween(items[index].date, item.date);
        return Math.abs(gap - frequency) <= 1;
      });

      if (!isRegular) {
        continue;
      }

      const totalPay = items.reduce((total, item) => total + item.amount, 0);
      const averagePay = totalPay / items.length;
      const lastPayday = items[items.length - 1].date;

      matches.push({
        employer: description,
        frequencyDays: frequency,
        averagePay,
        lastPayday,
        nextPayday: addDays(lastPayday, frequency),
        count: items.length,
      });
    }
  });

  if (matches.length === 0) {
    return null;
  }

  // console.log(matches, "MATCHES")

  matches.sort((first, second) => {
    const dateDifference = second.lastPayday.localeCompare(first.lastPayday);
    return dateDifference || second.count - first.count;
  });

  const { count, ...payroll } = matches[0];
  return payroll;
};

// Calculates the earned amount and the user's available advance limit.
export const calculateLimit = async (userId: number): Promise<LimitDetails> => {
  const payroll = await findPayroll(userId);

  // console.log(payroll,"payroll")
  if (!payroll) {
    return {
      availableLimit: 0,
      earnedSoFar: 0,
      payroll: null,
      reasonCode: "PAYROLL_NOT_DETECTED",
      reason: "We couldn't identify a regular weekly or biweekly payroll yet.",
    };
  }

  const today = getTodayDate();

  const daysSincePayday = Math.min(
    payroll.frequencyDays,
    Math.max(0, daysBetween(payroll.lastPayday, today)),
  );

  const earnedSoFar =
    payroll.averagePay * (daysSincePayday / payroll.frequencyDays);

  const calculatedLimit = Math.min(earnedSoFar * 0.5, 500);
  const availableLimit =
    Math.floor((calculatedLimit + Number.EPSILON) * 100) / 100;

  if (availableLimit <= 0) {
    return {
      availableLimit: 0,
      earnedSoFar: Number(earnedSoFar.toFixed(2)),
      payroll,
      reasonCode: "NO_EARNED_AMOUNT",
      reason:
        "Your available amount will appear after earnings begin accumulating for the current pay cycle.",
    };
  }

  return {
    availableLimit,
    earnedSoFar: Number(earnedSoFar.toFixed(2)),
    payroll,
    reasonCode: null,
    reason: null,
  };
};
