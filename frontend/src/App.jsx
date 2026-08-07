import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const CATEGORIES = ["Food", "Travel", "Shopping", "Bills", "Rent", "Health", "Education", "Entertainment", "Other"];
const COLORS = ["#2563eb", "#16a34a", "#f97316", "#dc2626", "#7c3aed", "#0891b2", "#ca8a04", "#db2777", "#64748b"];

const emptyExpense = {
  title: "",
  amount: "",
  category: "Food",
  date: new Date().toISOString().slice(0, 10),
  notes: "",
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function monthKey(dateValue) {
  return new Date(dateValue).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

function App() {
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [token, setToken] = useState(() => localStorage.getItem("expenseTrackerToken") || "");
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("expenseTrackerUser") || "null"));
  const [expenses, setExpenses] = useState([]);
  const [expenseForm, setExpenseForm] = useState(emptyExpense);
  const [editingId, setEditingId] = useState("");
  const [budget, setBudget] = useState(() => Number(localStorage.getItem("expenseTrackerBudget") || 30000));
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [insights, setInsights] = useState("");
  const [insightSource, setInsightSource] = useState("local");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const authHeaders = useMemo(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const fetchExpenses = async () => {
    if (!token) return;
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/expenses`, { headers: authHeaders });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load expenses.");
      }

      setExpenses(data.expenses);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchInsights = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/insights`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ budget }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to generate insights.");
      }

      setInsights(data.insights);
      setInsightSource(data.source);
    } catch (error) {
      setInsights(error.message);
      setInsightSource("local");
    }
  };

  useEffect(() => {
    if (token) {
      fetchExpenses();
    }
  }, [token]);

  useEffect(() => {
    localStorage.setItem("expenseTrackerBudget", String(budget));
    if (token) {
      fetchInsights();
    }
  }, [expenses, budget, token]);

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch = [expense.title, expense.notes, expense.category]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "All" || expense.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthExpenses = expenses.filter((expense) => {
      const date = new Date(expense.date);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });
    const monthTotal = currentMonthExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
    const total = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

    return {
      total,
      monthTotal,
      count: expenses.length,
      average: expenses.length ? total / expenses.length : 0,
      remaining: budget - monthTotal,
      budgetPercent: budget > 0 ? Math.min((monthTotal / budget) * 100, 140) : 0,
    };
  }, [expenses, budget]);

  const categoryData = useMemo(() => {
    const totals = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
      return acc;
    }, {});
    return Object.entries(totals).map(([category, amount]) => ({ category, amount }));
  }, [expenses]);

  const monthlyData = useMemo(() => {
    const totals = expenses.reduce((acc, expense) => {
      const key = monthKey(expense.date);
      acc[key] = (acc[key] || 0) + Number(expense.amount);
      return acc;
    }, {});
    return Object.entries(totals)
      .map(([month, amount]) => ({ month, amount }))
      .slice(-6);
  }, [expenses]);

  const handleAuth = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/auth/${authMode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("expenseTrackerToken", data.token);
      localStorage.setItem("expenseTrackerUser", JSON.stringify(data.user));
      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExpenseSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const url = editingId ? `${API_URL}/expenses/${editingId}` : `${API_URL}/expenses`;
    const method = editingId ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify(expenseForm),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save expense.");
      }

      setExpenseForm(emptyExpense);
      setEditingId("");
      await fetchExpenses();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const editExpense = (expense) => {
    setEditingId(expense.id);
    setExpenseForm({
      title: expense.title,
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      notes: expense.notes || "",
    });
  };

  const deleteExpense = async (id) => {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/expenses/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Unable to delete expense.");
      }

      await fetchExpenses();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const clearAll = async () => {
    if (!window.confirm("Delete all expenses?")) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/expenses`, { method: "DELETE", headers: authHeaders });
      if (!response.ok) {
        throw new Error("Unable to clear expenses.");
      }
      setExpenses([]);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken("");
    setUser(null);
    setExpenses([]);
    localStorage.removeItem("expenseTrackerToken");
    localStorage.removeItem("expenseTrackerUser");
  };

  if (!token) {
    return (
      <main className="auth-page">
        <section className="auth-panel">
          <div className="brand-block">
            <span className="eyebrow">Expense Tracker with AI</span>
            <h1>Track spending, spot patterns, and get smarter with every rupee.</h1>
            <p>Login or create an account to manage expenses, view charts, and generate Gemini-ready finance insights.</p>
          </div>

          <form className="auth-form" onSubmit={handleAuth}>
            <div className="mode-switch" role="tablist" aria-label="Authentication mode">
              <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>
                Login
              </button>
              <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}>
                Register
              </button>
            </div>

            {authMode === "register" && (
              <label>
                Name
                <input value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} required />
              </label>
            )}

            <label>
              Email
              <input type="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} required />
            </label>

            <label>
              Password
              <input
                type="password"
                minLength={6}
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                required
              />
            </label>

            {message && <p className="form-message">{message}</p>}
            <button className="primary-button" disabled={loading}>
              {loading ? "Please wait..." : authMode === "login" ? "Login" : "Create account"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <span className="eyebrow">Dashboard</span>
          <h1>AI Expense Tracker</h1>
        </div>
        <div className="user-actions">
          <span>{user?.name}</span>
          <button className="ghost-button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {message && <p className="banner">{message}</p>}

      <section className="stats-grid">
        <article className="metric">
          <span>Total spend</span>
          <strong>{formatCurrency(stats.total)}</strong>
        </article>
        <article className="metric">
          <span>This month</span>
          <strong>{formatCurrency(stats.monthTotal)}</strong>
        </article>
        <article className="metric">
          <span>Transactions</span>
          <strong>{stats.count}</strong>
        </article>
        <article className="metric">
          <span>Average</span>
          <strong>{formatCurrency(stats.average)}</strong>
        </article>
      </section>

      <section className="workspace-grid">
        <div className="left-column">
          <section className="panel budget-panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">Monthly budget</span>
                <h2>{formatCurrency(budget)}</h2>
              </div>
              <input type="number" min="0" value={budget} onChange={(event) => setBudget(Number(event.target.value))} aria-label="Monthly budget" />
            </div>
            <div className="progress-track">
              <div className={stats.remaining < 0 ? "progress-fill danger" : "progress-fill"} style={{ width: `${Math.min(stats.budgetPercent, 100)}%` }} />
            </div>
            <p>
              {stats.remaining >= 0
                ? `${formatCurrency(stats.remaining)} remaining this month.`
                : `${formatCurrency(Math.abs(stats.remaining))} over budget this month.`}
            </p>
          </section>

          <section className="panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">{editingId ? "Update" : "Create"}</span>
                <h2>{editingId ? "Edit expense" : "Add expense"}</h2>
              </div>
            </div>
            <form className="expense-form" onSubmit={handleExpenseSubmit}>
              <label>
                Title
                <input value={expenseForm.title} onChange={(event) => setExpenseForm({ ...expenseForm, title: event.target.value })} required />
              </label>
              <div className="form-row">
                <label>
                  Amount
                  <input type="number" min="1" value={expenseForm.amount} onChange={(event) => setExpenseForm({ ...expenseForm, amount: event.target.value })} required />
                </label>
                <label>
                  Date
                  <input type="date" value={expenseForm.date} onChange={(event) => setExpenseForm({ ...expenseForm, date: event.target.value })} required />
                </label>
              </div>
              <label>
                Category
                <select value={expenseForm.category} onChange={(event) => setExpenseForm({ ...expenseForm, category: event.target.value })}>
                  {CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label>
                Notes
                <textarea value={expenseForm.notes} onChange={(event) => setExpenseForm({ ...expenseForm, notes: event.target.value })} rows="3" />
              </label>
              <div className="button-row">
                <button className="primary-button" disabled={loading}>
                  {editingId ? "Update expense" : "Add expense"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => {
                      setEditingId("");
                      setExpenseForm(emptyExpense);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>

        <div className="right-column">
          <section className="panel insights-panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">{insightSource === "gemini" ? "Gemini AI" : "Local AI fallback"}</span>
                <h2>Smart insights</h2>
              </div>
              <button className="ghost-button" onClick={fetchInsights}>
                Refresh
              </button>
            </div>
            <div className="insight-list">
              {(insights || "Insights will appear after your first expense.")
                .split("\n")
                .filter(Boolean)
                .map((line) => (
                  <p key={line}>{line.replace(/^[-*]\s*/, "")}</p>
                ))}
            </div>
          </section>

          <section className="chart-grid">
            <article className="panel chart-panel">
              <h2>By category</h2>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={categoryData} dataKey="amount" nameKey="category" outerRadius={88} label>
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </article>

            <article className="panel chart-panel">
              <h2>Monthly trend</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Bar dataKey="amount" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </article>
          </section>
        </div>
      </section>

      <section className="panel transactions-panel">
        <div className="panel-title">
          <div>
            <span className="eyebrow">CRUD</span>
            <h2>Transactions</h2>
          </div>
          <div className="filters">
            <input placeholder="Search expenses" value={search} onChange={(event) => setSearch(event.target.value)} />
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option>All</option>
              {CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
            <button className="ghost-button danger-text" onClick={clearAll}>
              Clear all
            </button>
          </div>
        </div>

        <div className="transaction-list">
          {filteredExpenses.length === 0 ? (
            <p className="empty-state">No expenses found.</p>
          ) : (
            filteredExpenses.map((expense) => (
              <article className="transaction" key={expense.id}>
                <div>
                  <strong>{expense.title}</strong>
                  <span>
                    {expense.category} · {new Date(expense.date).toLocaleDateString("en-IN")}
                  </span>
                  {expense.notes && <small>{expense.notes}</small>}
                </div>
                <div className="transaction-actions">
                  <strong>{formatCurrency(expense.amount)}</strong>
                  <button onClick={() => editExpense(expense)}>Edit</button>
                  <button className="danger-text" onClick={() => deleteExpense(expense.id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
