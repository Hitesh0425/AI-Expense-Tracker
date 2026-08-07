import "./ExpenseForm.css";
import { useState, useEffect } from "react";
function ExpenseForm({
  addExpense,
  editingExpense,
  updateExpense,
  cancelEdit
}) {
const [title, setTitle] = useState("");
const [amount, setAmount] = useState("");
const [category, setCategory] = useState("");
const [date, setDate] = useState(""); 
const [error, setError] = useState("");
const resetForm = () => {
  setTitle("");
  setAmount("");
  setCategory("Food");
  setDate("");
};
useEffect(() => {
  if (editingExpense) {
    setTitle(editingExpense.title);
    setAmount(editingExpense.amount);
    setCategory(editingExpense.category);
    setDate(editingExpense.date);
  }
}, [editingExpense]);
const handleSubmit = (e) => {
  e.preventDefault();
  if (title.trim() === "") {
  setError("Title is required.");
  return;
}

if (amount === "" || Number(amount) <= 0) {
  setError("Amount must be greater than 0.");
  return;
}

if (category === "") {
  setError("Please select a category.");
  return;
}

if (date === "") {
  setError("Date is required.");
  return;
}

setError("");

  const newExpense = {
    id: crypto.randomUUID(),
    title,
    amount,
    category,
    date,
  };

  if (editingExpense) {
  const updatedExpense = {
    id: editingExpense.id,
    title,
    amount,
    category,
    date,
  };

  updateExpense(updatedExpense);
} else {
  const newExpense = {
    id: crypto.randomUUID(),
    title,
    amount,
    category,
    date,
  };
  addExpense(newExpense);
}
resetForm();
}
  return (
    <div>
      <h2>Add Expense</h2>

      <form 
      className="expense-form"
      onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Expense Title"
          value={title}
          onChange={(e)=> setTitle(e.target.value)}
        />

        <br /><br />

        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e)=> setAmount(e.target.value)}
        />

        <br /><br />

        <select
            value={category}
            onChange={(e)=> setCategory(e.target.value)}
            >
          <option value="">Select Category</option>
          <option>Food</option>
          <option value="Other">Other</option>
          <option>Travel</option>
          <option>Shopping</option>
          <option>Bills</option>
          <option>Entertainment</option>
        </select>

        <br /><br />

        <input type="date"
               value={date}
               onChange={(e)=> setDate(e.target.value)}
        />

        <br /><br />
        {error && (
  <p className="error-message">
    {error}
  </p>
)}

        <button type="submit">
  {editingExpense ? "Update Expense" : "Add Expense"}
</button>
{editingExpense && (
  <button
    type="button"
    onClick={() => {
      cancelEdit();
      resetForm();
    }}
  >
    Cancel Edit
  </button>
)}
      </form>
    </div>
  );
}

export default ExpenseForm;