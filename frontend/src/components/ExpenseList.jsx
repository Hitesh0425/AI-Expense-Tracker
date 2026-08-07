import "./ExpenseList.css";

function ExpenseList({ expenses, deleteExpense, editExpense }) {
  // Returns a different color for each expense category
  const getCategoryColor = (category) => {
    switch (category) {
      case "Food":
        return "green";

      case "Other":
        return "gray";

      case "Travel":
        return "royalblue";

      case "Shopping":
        return "orange";

      case "Bills":
        return "crimson";

      case "Entertainment":
        return "purple";

      default:
        return "gray";
    }
  };
  const formatDate = (date) => {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

  return (
    <div>
      <h2>Expenses</h2>

      {expenses.length === 0 ? (
        <p>No expenses added yet.</p>
      ) : (
        <div className="expense-list">
          {expenses.map((expense) => (
            <div className="expense-item" key={expense.id}>

              {/* Left Side: Title, Category and Date */}
              <div className="expense-info">
                <h3>{expense.title}</h3>

                <div className="expense-details">
                  <span
                    style={{
                      backgroundColor: getCategoryColor(
                        expense.category
                      ),
                      color: "white",
                      padding: "4px 8px",
                      borderRadius: "6px",
                    }}
                  >
                    {expense.category}
                  </span>

                  <span>{formatDate(expense.date)}</span>
                </div>
              </div>

              {/* Right Side: Amount and Buttons */}
              <div className="expense-actions">
                <h2>₹{expense.amount}</h2>

                <button
                  onClick={() => editExpense(expense)}
                >
                  Edit
                </button>

                <button
                  className="delete-btn"
                  onClick={() =>
                    deleteExpense(expense.id)
                  }
                >
                  Delete
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ExpenseList;