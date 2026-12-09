import axios from "axios";

// Returns a useful message from an API error or the provided fallback.
export const getErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || fallback;
    }

    return fallback;
};

// Formats a date value for display in the activity table and payroll details.
export const formatDate = (value: string | null): string => {
    if (!value) {
        return "—";
    }

    const datePart = value.slice(0, 10);
    const [year, month, day] = datePart.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric"
    });
};
