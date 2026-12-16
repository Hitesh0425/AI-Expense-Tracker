const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");
const sessions = new Map();

app.use(cors());
app.use(express.json());

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [], expenses: [] }, null, 2));
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeStore(store) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
  return { salt, hash };
}

function createToken(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, userId);
  return token;
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const userId = sessions.get(token);

  if (!userId) {
    return res.status(401).json({ message: "Please login first." });
  }

  const store = readStore();
  const user = store.users.find((item) => item.id === userId);

  if (!user) {
    return res.status(401).json({ message: "User session is no longer valid." });
  }

  req.user = user;
  req.store = store;
  next();
}

function normalizeExpense(input, userId, existingId) {
  const title = String(input.title || "").trim();
  const amount = Number(input.amount);
  const category = String(input.category || "").trim();
  const date = String(input.date || "").trim();
  const notes = String(input.notes || "").trim();

  if (!title || !category || !date || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return {
    id: existingId || crypto.randomUUID(),
    userId,
    title,
    amount,
    category,
    date,
    notes,
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function buildLocalInsights(expenses, budget) {
  const total = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const monthlyTotal = expenses
    .filter((expense) => {
      const date = new Date(expense.date);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, expense) => sum + Number(expense.amount), 0);

  const byCategory = expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
    return acc;
  }, {});

  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const budgetUsed = budget > 0 ? Math.round((monthlyTotal / budget) * 100) : 0;
  const insights = [];

  if (!expenses.length) {
    insights.push("Add a few expenses to unlock better spending insights.");
  } else if (budgetUsed > 100) {
    insights.push(`You are ${budgetUsed - 100}% over this month's budget. Pause non-essential spending first.`);
  } else if (budgetUsed > 80) {
    insights.push(`You have used ${budgetUsed}% of this month's budget. Keep new purchases intentional.`);
  } else {
    insights.push(`You have used ${budgetUsed}% of this month's budget. Your current pace looks manageable.`);
  }

  if (topCategory) {
    const share = total > 0 ? Math.round((topCategory[1] / total) * 100) : 0;
    insights.push(`${topCategory[0]} is your biggest category at ${share}% of all recorded spending.`);
    insights.push(`Try trimming ${topCategory[0]} by 10% to save about Rs ${Math.round(topCategory[1] * 0.1)}.`);
  }

  return insights.join("\n");
}

app.get("/", (req, res) => {
  res.json({ message: "AI Expense Tracker Backend is running." });
});

app.post("/api/auth/register", (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ message: "Name, valid email, and 6+ character password are required." });
  }

  const store = readStore();
  if (store.users.some((user) => user.email === email)) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }

  const passwordHash = hashPassword(password);
  const user = { id: crypto.randomUUID(), name, email, ...passwordHash, createdAt: new Date().toISOString() };
  store.users.push(user);
  writeStore(store);

  const token = createToken(user.id);
  res.status(201).json({ token, user: publicUser(user) });
});

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const store = readStore();
  const user = store.users.find((item) => item.email === email);

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const passwordHash = hashPassword(password, user.salt);
  if (passwordHash.hash !== user.hash) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const token = createToken(user.id);
  res.json({ token, user: publicUser(user) });
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.get("/api/expenses", requireAuth, (req, res) => {
  const expenses = req.store.expenses
    .filter((expense) => expense.userId === req.user.id)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json({ expenses });
});

app.post("/api/expenses", requireAuth, (req, res) => {
  const expense = normalizeExpense(req.body, req.user.id);

  if (!expense) {
    return res.status(400).json({ message: "Title, amount, category, and date are required." });
  }

  req.store.expenses.push(expense);
  writeStore(req.store);
  res.status(201).json({ expense });
});

app.put("/api/expenses/:id", requireAuth, (req, res) => {
  const index = req.store.expenses.findIndex(
    (expense) => expense.id === req.params.id && expense.userId === req.user.id
  );

  if (index === -1) {
    return res.status(404).json({ message: "Expense not found." });
  }

  const expense = normalizeExpense(req.body, req.user.id, req.params.id);
  if (!expense) {
    return res.status(400).json({ message: "Title, amount, category, and date are required." });
  }

  req.store.expenses[index] = { ...req.store.expenses[index], ...expense };
  writeStore(req.store);
  res.json({ expense: req.store.expenses[index] });
});

app.delete("/api/expenses/:id", requireAuth, (req, res) => {
  const before = req.store.expenses.length;
  req.store.expenses = req.store.expenses.filter(
    (expense) => !(expense.id === req.params.id && expense.userId === req.user.id)
  );

  if (req.store.expenses.length === before) {
    return res.status(404).json({ message: "Expense not found." });
  }

  writeStore(req.store);
  res.status(204).send();
});

app.delete("/api/expenses", requireAuth, (req, res) => {
  req.store.expenses = req.store.expenses.filter((expense) => expense.userId !== req.user.id);
  writeStore(req.store);
  res.status(204).send();
});

app.post("/api/insights", requireAuth, async (req, res) => {
  const expenses = req.store.expenses.filter((expense) => expense.userId === req.user.id);
  const budget = Number(req.body.budget || 0);
  const fallback = buildLocalInsights(expenses, budget);

  if (!process.env.GEMINI_API_KEY) {
    return res.json({ source: "local", insights: fallback });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Give 4 concise, practical personal finance insights for this expense data. Use Indian Rupees. Budget: ${budget}. Expenses: ${JSON.stringify(expenses.slice(0, 100))}`,
                },
              ],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n").trim();
    res.json({ source: "gemini", insights: text || fallback });
  } catch (error) {
    res.json({ source: "local", insights: fallback, warning: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
const server = app.listen(PORT, () => {
    console.log("================================");
    console.log("BACKEND STARTED SUCCESSFULLY");
    console.log("PORT:", PORT);
    console.log("URL: http://localhost:" + PORT);
    console.log("================================");
});

server.on("error", (err) => {
    console.error("SERVER ERROR:", err);
});
