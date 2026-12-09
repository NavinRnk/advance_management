// Returns the configured assessment date or today's date.
export const getTodayDate = (): string => {
    const configuredDate = process.env.TODAY;

    if (configuredDate) {
        return configuredDate;
    }

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Adds a number of days without timezone differences.
export const addDays = (dateString: string, days: number): string => {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};

// Returns the whole number of days between two dates.
export const daysBetween = (startDate: string, endDate: string): number => {
    const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
    const end = new Date(`${endDate}T00:00:00.000Z`).getTime();

    return Math.floor((end - start) / 86400000);
};

// Checks whether a value is a real YYYY-MM-DD date.
export const isValidDate = (value: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
