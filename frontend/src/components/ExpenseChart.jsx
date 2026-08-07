import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import "./ExpenseChart.css";

function ExpenseChart({ data, darkMode }) {
  return (
    <div className="expense-chart">
      <h2>Spending by Category</h2>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <XAxis dataKey="category" />
          <YAxis />

          <Tooltip
            contentStyle={{
              backgroundColor: darkMode ? "#2a2a2a" : "white",
              color: darkMode ? "white" : "black",
              border: darkMode
                ? "1px solid #444"
                : "1px solid #ccc",
              borderRadius: "8px",
            }}
            formatter={(value) => [`₹${value}`, "Amount"]}
          />

          <Bar
            dataKey="amount"
            fill="#4169e1"
            radius={[8, 8, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ExpenseChart;