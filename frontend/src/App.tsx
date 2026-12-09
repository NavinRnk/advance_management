import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import api from "./api";
import {
    getErrorMessage,
    formatDate
} from "./helper/common_helper";
import "./App.css";

interface User {
    id: number;
    name: string;
    subscription_active: boolean;
}

interface PayrollDetails {
    employer: string;
    frequencyDays: 7 | 14;
    averagePay: number;
    lastPayday: string;
    nextPayday: string;
}

interface LimitResponse {
    availableLimit: number;
    earnedSoFar: number;
    payroll: PayrollDetails | null;
    reasonCode: string | null;
    reason: string | null;
}

type AdvanceStatus = "REQUESTED" | "DISBURSED" | "REPAID" | "REPAYMENT_FAILED";

interface Advance {
    id: number;
    user_id: number;
    amount: string;
    status: AdvanceStatus;
    repayment_date: string | null;
    created_at: string;
}

interface ImportIssue {
    row: number;
    reason: string;
}

interface ImportResponse {
    message: string;
    imported: number;
    skipped: number;
    issues: ImportIssue[];
}

// Displays payroll details, advance requests and repayment history.
function App() {
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUserId, setSelectedUserId] = useState("");
    const [limit, setLimit] = useState<LimitResponse | null>(null);
    const [history, setHistory] = useState<Advance[]>([]);
    const [amount, setAmount] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [importSummary, setImportSummary] = useState<ImportResponse | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [repaymentLoadingId, setRepaymentLoadingId] = useState<number | null>(null);

    const selectedUser = users.find(
        (user) => String(user.id) === selectedUserId
    );

    // Clears the current error or success message after five seconds.
    useEffect(() => {
        if (!error && !success) {
            return;
        }

        // Hides both message types after the display period ends.
        const messageTimer = window.setTimeout(() => {
            setError("");
            setSuccess("");
        }, 10000);

        return () => window.clearTimeout(messageTimer);
    }, [error, success]);

    // Loads the selected user's available limit and advance history.
    const loadUserData = useCallback(async (userId: string) => {
        if (!userId) {
            return;
        }

        try {
            const [limitResponse, historyResponse] = await Promise.all([
                api.get<LimitResponse>(`/users/${userId}/limit`),
                api.get<{ data: Advance[] }>(`/users/${userId}/advances`)
            ]);

            setLimit(limitResponse.data);
            setHistory(historyResponse.data.data || []);
        } catch (requestError) {
            setError(getErrorMessage(requestError, "Unable to load user information."));
        }
    }, []);

    // Loads the available users when the page first opens.
    useEffect(() => {
        // Gets the user list from the backend.
        const loadUsers = async () => {
            try {
                const response = await api.get<{ data: User[] }>("/users");
                const userList = response.data.data || [];

                setUsers(userList);

                if (userList.length > 0) {
                    setSelectedUserId(String(userList[0].id));
                }
            } catch (requestError) {
                setError(getErrorMessage(requestError, "Unable to load users. Check the API connection."));
            }
        };

        loadUsers();
    }, []);

    // Refreshes the page data whenever the selected user changes.
    useEffect(() => {
        if (selectedUserId) {
            setError("");
            setSuccess("");
            setImportSummary(null);
            setSelectedFile(null);
            setAmount("");
            loadUserData(selectedUserId);
        }
    }, [selectedUserId, loadUserData]);

    // Updates the selected user from the account dropdown.
    const handleUserChange = (event: ChangeEvent<HTMLSelectElement>) => {
        setSelectedUserId(event.target.value);
    };

    // Stores the CSV file selected by the user.
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] || null;
        setSelectedFile(file);
        setImportSummary(null);
        setError("");
    };

    // Uploads bank transactions and refreshes payroll details after import.
    const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!selectedFile || !selectedUserId) {
            setError("Choose a CSV file before uploading.");
            return;
        }

        const formData = new FormData();
        formData.append("file", selectedFile);

        setUploading(true);
        setError("");
        setSuccess("");
        setImportSummary(null);

        try {
            const response = await api.post<ImportResponse>(
                `/users/${selectedUserId}/upload`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            setImportSummary(response.data);
            setSuccess(response.data.message);
            setSelectedFile(null);

            const fileInput = document.getElementById("bank-file") as HTMLInputElement;
            if (fileInput) {
                fileInput.value = "";
            }

            await loadUserData(selectedUserId);
        } catch (requestError) {
            setError(getErrorMessage(requestError, "Unable to upload the CSV file."));
        } finally {
            setUploading(false);
        }
    };

    // Validates and submits a new advance request.
    const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const requestedAmount = Number(amount);

        if (!amount || !Number.isFinite(requestedAmount) || requestedAmount <= 0) {
            setError("Enter an amount greater than $0.00.");
            return;
        }

        if (!limit || requestedAmount > limit.availableLimit) {
            setError(`The maximum available amount is $${(limit?.availableLimit || 0).toFixed(2)}.`);
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.post(
                `/users/${selectedUserId}/advances`,
                { amount: requestedAmount }
            );

            setSuccess(response.data.message);
            setAmount("");
            await loadUserData(selectedUserId);
        } catch (requestError) {
            setError(getErrorMessage(requestError, "Unable to submit the advance request."));
        } finally {
            setLoading(false);
        }
    };

    // Sends the selected repayment result to the backend simulator.
    const handleRepaymentResult = async (
        advanceId: number,
        result: "SUCCESS" | "FAILED"
    ) => {
        setRepaymentLoadingId(advanceId);
        setError("");
        setSuccess("");

        try {
            const response = await api.post(
                `/advances/${advanceId}/repayment-result`,
                { result }
            );

            setSuccess(response.data.message);
            await loadUserData(selectedUserId);
        } catch (requestError) {
            setError(getErrorMessage(requestError, "Unable to update the repayment result."));
        } finally {
            setRepaymentLoadingId(null);
        }
    };

    const outstandingAdvance = history.find(
        (advance) =>
            advance.status === "REQUESTED" ||
            advance.status === "DISBURSED" ||
            advance.status === "REPAYMENT_FAILED"
    );

    return (
        <div className="app-shell">
            <header className="topbar">
                <div className="topbar-inner">
                    <div className="brand-mark">A</div>
                    <div>
                        <h1>Advance Management</h1>
                        <p>Payroll-based access to your earned amount</p>
                    </div>
                    <div className="user-picker">
                        <label htmlFor="user-select">Viewing account</label>
                        <select
                            id="user-select"
                            value={selectedUserId}
                            onChange={handleUserChange}
                            disabled={users.length === 0}
                        >
                            {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </header>

            <main className="page-content">
                {error && <div className="alert alert-error" role="alert">{error}</div>}
                {success && <div className="alert alert-success" role="status">{success}</div>}

                <section className="summary-grid">
                    <div className="limit-card">
                        <div className="limit-topline">
                            <span>AVAILABLE ADVANCE LIMIT</span>
                            <span className="limit-symbol">$</span>
                        </div>
                        <div className="limit-amount">
                            ${Number(limit?.availableLimit || 0).toFixed(2)}
                        </div>
                        <p>Amount currently available to request</p>
                        {limit?.reason && (
                            <div className="limit-reason">{limit.reason}</div>
                        )}
                    </div>

                    <div className="payroll-card panel">
                        <div className="section-heading">
                            <div>
                                <span className="eyebrow">PAYROLL OVERVIEW</span>
                                <h2>Detected payroll</h2>
                            </div>
                            <span className={`payroll-indicator ${limit?.payroll ? "active" : ""}`}>
                                {limit?.payroll ? "Detected" : "Waiting"}
                            </span>
                        </div>

                        {limit?.payroll ? (
                            <div className="payroll-details">
                                <div>
                                    <span>Employer</span>
                                    <strong>{limit.payroll.employer}</strong>
                                </div>
                                <div>
                                    <span>Pay frequency</span>
                                    <strong>{limit.payroll.frequencyDays === 7 ? "Weekly" : "Biweekly"}</strong>
                                </div>
                                <div>
                                    <span>Average pay</span>
                                    <strong>${limit.payroll.averagePay.toFixed(2)}</strong>
                                </div>
                                <div>
                                    <span>Last payday</span>
                                    <strong>{formatDate(limit.payroll.lastPayday)}</strong>
                                </div>
                                <div>
                                    <span>Next expected payday</span>
                                    <strong>{formatDate(limit.payroll.nextPayday)}</strong>
                                </div>
                                <div>
                                    <span>Earned so far</span>
                                    <strong>${Number(limit.earnedSoFar || 0).toFixed(2)}</strong>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-payroll">
                                Upload bank transactions to identify a regular payroll.
                            </div>
                        )}
                    </div>
                </section>

                <section className="main-grid">
                    <div className="panel upload-panel">
                        <div className="section-heading">
                            <div>
                                <span className="eyebrow">BANK TRANSACTIONS</span>
                                <h2>Upload CSV</h2>
                            </div>
                        </div>
                        <p className="panel-description">
                            Upload a CSV containing date, description and amount columns.
                        </p>
                        <form onSubmit={handleUpload}>
                            <label className="file-drop" htmlFor="bank-file">
                                <span className="upload-icon">↑</span>
                                <strong>{selectedFile ? selectedFile.name : "Choose a CSV file"}</strong>
                                <input
                                    id="bank-file"
                                    type="file"
                                    accept=".csv,text/csv"
                                    onChange={handleFileChange}
                                />
                            </label>
                            <button className="button button-primary" type="submit" disabled={!selectedFile || uploading}>
                                {uploading ? "Uploading..." : "Upload transactions"}
                            </button>
                        </form>

                        {importSummary && (
                            <div className="import-summary">
                                <div className="import-counts">
                                    <div><strong>{importSummary.imported}</strong><span>Imported</span></div>
                                    <div><strong>{importSummary.skipped}</strong><span>Skipped</span></div>
                                </div>
                                {importSummary.issues.length > 0 && (
                                    <div className="issue-list">
                                        {importSummary.issues.map((issue, index) => (
                                            <p key={`${issue.row}-${index}`}>
                                                Row {issue.row}: {issue.reason}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="panel request-panel">
                        <div className="section-heading">
                            <div>
                                <span className="eyebrow">ACCESS YOUR EARNINGS</span>
                                <h2>Request an advance</h2>
                            </div>
                        </div>
                        <p className="panel-description">
                            Enter an amount up to your available advance limit.
                        </p>
                        <form onSubmit={handleRequest}>
                            <label className="field-label" htmlFor="advance-amount">Amount (USD)</label>
                            <div className="amount-input">
                                <span>$</span>
                                <input
                                    id="advance-amount"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    max={limit?.availableLimit || 0}
                                    placeholder="0.00"
                                    value={amount}
                                    onChange={(event) => setAmount(event.target.value)}
                                    disabled={!limit || limit.availableLimit <= 0 || loading}
                                />
                            </div>
                            <div className="input-hint">
                                Available: <strong>${Number(limit?.availableLimit || 0).toFixed(2)}</strong>
                            </div>
                            <button
                                className="button button-dark"
                                type="submit"
                                disabled={loading || !limit || limit.availableLimit <= 0}
                            >
                                {loading ? "Submitting..." : "Get Advance"}
                            </button>
                        </form>
                        {selectedUser && !selectedUser.subscription_active && (
                            <p className="inline-note">This account's subscription is inactive.</p>
                        )}
                    </div>
                </section>

                <section className="panel history-panel">
                    <div className="section-heading history-heading">
                        <div>
                            <span className="eyebrow">ACTIVITY</span>
                            <h2>Advance history</h2>
                            <p className="panel-description">Your recent and previous advance requests.</p>
                        </div>
                        <span className="history-count">{history.length} {history.length === 1 ? "record" : "records"}</span>
                    </div>

                    {history.length === 0 ? (
                        <div className="empty-history">
                            <div className="empty-history-icon">↗</div>
                            <strong>No advance history yet</strong>
                            <span>Your requests will appear here.</span>
                        </div>
                    ) : (
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Reference</th>
                                        <th>Request date</th>
                                        <th>Amount</th>
                                        <th>Repayment date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.map((advance) => (
                                        <tr key={advance.id}>
                                            <td className="reference-cell">ADV-{String(advance.id).padStart(4, "0")}</td>
                                            <td>{formatDate(advance.created_at)}</td>
                                            <td className="amount-cell">${Number(advance.amount).toFixed(2)}</td>
                                            <td>{formatDate(advance.repayment_date)}</td>
                                            <td>
                                                <span className={`status-pill ${advance.status.toLowerCase()}`}>
                                                    {advance.status.replace("_", " ")}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="panel simulator-panel">
                    <div className="section-heading">
                        <div>
                            <span className="eyebrow">DEMO TOOL</span>
                            <h2>Bank repayment simulator</h2>
                            <p className="panel-description">
                                Send a simulated bank result for the outstanding advance.
                            </p>
                        </div>
                    </div>

                    {outstandingAdvance ? (
                        <div className="simulator-content">
                            <div className="simulator-advance">
                                <div>
                                    <span>Outstanding advance</span>
                                    <strong>ADV-{String(outstandingAdvance.id).padStart(4, "0")}</strong>
                                </div>
                                <strong>${Number(outstandingAdvance.amount).toFixed(2)}</strong>
                                <span className={`status-pill ${outstandingAdvance.status.toLowerCase()}`}>
                                    {outstandingAdvance.status.replace("_", " ")}
                                </span>
                            </div>
                            <div className="simulator-actions">
                                <button
                                    className="button button-success"
                                    onClick={() => handleRepaymentResult(outstandingAdvance.id, "SUCCESS")}
                                    disabled={repaymentLoadingId === outstandingAdvance.id}
                                >
                                    Repayment Success
                                </button>
                                <button
                                    className="button button-outline-danger"
                                    onClick={() => handleRepaymentResult(outstandingAdvance.id, "FAILED")}
                                    disabled={repaymentLoadingId === outstandingAdvance.id}
                                >
                                    Repayment Failed
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="simulator-empty">
                            There is no outstanding advance to process right now.
                        </div>
                    )}
                </section>

            </main>
        </div>
    );
}


export default App;
