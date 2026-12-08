
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

// const API_URL = "http://localhost:8080/api";
const API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";
const USER_ID = 1;

function App() {
    const [availableLimit, setAvailableLimit] = useState(0);
    const [amount, setAmount] = useState("");
    const [history, setHistory] = useState<any[]>([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    // Get available limit and advance history
    const loadData = async () => {
        try {
            const limitResponse = await axios.get(
                `${API_URL}/users/${USER_ID}/limit`
            );

            const historyResponse = await axios.get(
                `${API_URL}/users/${USER_ID}/advances`
            );

            console.log(limitResponse.data.availableLimit)

            setAvailableLimit(Number(limitResponse.data.availableLimit));
            setHistory(historyResponse.data.data || []);
        } catch (error) {
            console.error("Error loading data:", error);
            setError("Unable to load data. Please check the server.");
        }
    };

    // Load data when page opens
    useEffect(() => {
        loadData();
    }, []);

    // Request a new advance
    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        const requestedAmount = Number(amount);

        if (!amount || !Number.isFinite(requestedAmount) || requestedAmount <= 0) {
            setError("Please enter a valid amount greater than 0.");
            return;
        }

        if (requestedAmount > availableLimit) {
            setError(`Maximum available limit is ${availableLimit.toFixed(2)}.`);
            return;
        }

        try {
            setLoading(true);

            const response = await axios.post(
                `${API_URL}/users/${USER_ID}/advances`,
                {
                    amount: requestedAmount,
                }
            );

            setSuccess(response.data.message || "Advance requested successfully!");
            setAmount("");

            await loadData();
        } catch (error: any) {
            const message =
                error.response?.data?.message ||
                "Unable to request advance. Please try again.";

            setError(message);
        } finally {
            setLoading(false);
        }
    };

    // Format date for history table
    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "2-digit",
        });
    };

    return (
        <div className="app-container">
            <header className="app-header">
                <div>
                    <h1>Advance Management</h1>
                </div>
            </header>

            <main className="main-content">
                {/* Available Limit */}
                <section className="limit-card">
                    <div>
                        <p className="card-label">Available Advance Limit</p>
                        <h2>{availableLimit ? availableLimit.toFixed(2) : 0}</h2>
                        <p className="card-description">
                            Your currently available amount
                        </p>
                    </div>
                    {/* <div className="limit-icon"></div> */}
                </section>

                {/* Request Advance */}
                <section className="content-card">
                    <h2>Request Advance</h2>
                    
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="amount">Request Amount</label>

                            <input
                                type="number"
                                id="amount"
                                placeholder="Enter amount"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                min="0.01"
                                step="0.01"
                                max={availableLimit}
                            />

                            <small>
                                Maximum available: {availableLimit ? availableLimit.toFixed(2) : ""}
                            </small>
                        </div>

                        {error && (
                            <div className="message error-message">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="message success-message">
                                {success}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || availableLimit <= 0}
                        >
                            {loading ? "Processing..." : "Get Advance"}
                        </button>
                    </form>
                </section>

                {/* Advance History */}
                <section className="content-card history-section">
                    <div className="history-header">
                        <div>
                            <h2>Advance History</h2>
                            <p className="section-description">
                                View your previous advance requests.
                            </p>
                        </div>
                    </div>

                    {history.length === 0 ? (
                        <p className="empty-message">
                            No advance history found.
                        </p>
                    ) : (
                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Date</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {history.map((advance) => (
                                        <tr key={advance.id}>
                                            <td>#{advance.id}</td>
                                            <td>{formatDate(advance.created_at)}</td>
                                            <td>{Number(advance.amount).toFixed(2)}</td>
                                            <td>
                                                <span
                                                    className={`status-badge ${advance.status.toLowerCase()}`}
                                                >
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
            </main>
        </div>
    );
}

export default App;
