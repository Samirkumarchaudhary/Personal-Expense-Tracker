// Personal Expense Tracker
// Transactions are stored in the browser using localStorage.

const STORAGE_KEY = "pennywise-transactions";

const form = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const transactionList = document.getElementById("transaction-list");
const searchInput = document.getElementById("search");
const filterType = document.getElementById("filter-type");
const emptyState = document.getElementById("empty-state");
const toast = document.getElementById("toast");

let transactions = loadTransactions();
let toastTimer;

// Set today's date as the default date in the form.
dateInput.value = new Date().toISOString().slice(0, 10);

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not read saved transactions:", error);
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatCurrency(value) {
  return "Rs. " + Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function updateSummary() {
  const income = transactions
    .filter(item => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expenses = transactions
    .filter(item => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  document.getElementById("income").textContent = formatCurrency(income);
  document.getElementById("expense").textContent = formatCurrency(expenses);
  document.getElementById("balance").textContent = formatCurrency(income - expenses);
  document.getElementById("transaction-count").textContent =
    `${transactions.length} ${transactions.length === 1 ? "record" : "records"}`;
}

function categorySymbol(category) {
  const symbols = {
    Food: "♨", Transport: "↗", Education: "▤", Shopping: "◇",
    Bills: "▣", Entertainment: "♫", Salary: "↙", Freelance: "✦", Other: "•"
  };
  return symbols[category] || "•";
}

function renderTransactions() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedType = filterType.value;

  const filtered = transactions
    .filter(item => {
      const matchesSearch =
        item.description.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm);
      const matchesType = selectedType === "all" || item.type === selectedType;
      return matchesSearch && matchesType;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  transactionList.innerHTML = "";

  filtered.forEach(item => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    const nameWrap = document.createElement("div");
    nameWrap.className = "transaction-name";

    const icon = document.createElement("span");
    icon.className = `transaction-icon ${item.type}`;
    icon.textContent = categorySymbol(item.category);

    const nameText = document.createElement("span");
    nameText.textContent = item.description;

    nameWrap.append(icon, nameText);
    nameCell.append(nameWrap);

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(item.date);

    const amountCell = document.createElement("td");
    amountCell.className = item.type === "income" ? "amount-income" : "amount-expense";
    amountCell.textContent = `${item.type === "income" ? "+" : "−"}${formatCurrency(item.amount)}`;

    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${item.description}`);
    deleteButton.addEventListener("click", () => deleteTransaction(item.id));
    actionCell.append(deleteButton);

    row.append(nameCell, dateCell, amountCell, actionCell);
    transactionList.append(row);
  });

  const noResults = filtered.length === 0;
  emptyState.style.display = noResults ? "block" : "none";
  if (noResults) {
    emptyState.querySelector("strong").textContent =
      transactions.length === 0 ? "No transactions yet" : "No matching transactions";
    emptyState.querySelector("p").textContent =
      transactions.length === 0
        ? "Add your first income or expense to get started."
        : "Try a different search or filter.";
  }

  document.getElementById("showing-label").textContent =
    `Showing ${filtered.length} of ${transactions.length} transactions`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
    showToast("Please enter valid transaction details.");
    return;
  }

  const transaction = {
    id: Date.now(),
    description,
    amount,
    type,
    category,
    date
  };

  transactions.push(transaction);
  saveTransactions();
  updateSummary();
  renderTransactions();

  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  typeInput.value = "expense";
  showToast("Transaction saved successfully!");
  descriptionInput.focus();
});

function deleteTransaction(id) {
  const transaction = transactions.find(item => item.id === id);
  if (!transaction) return;

  transactions = transactions.filter(item => item.id !== id);
  saveTransactions();
  updateSummary();
  renderTransactions();
  showToast("Transaction deleted.");
}

searchInput.addEventListener("input", renderTransactions);
filterType.addEventListener("change", renderTransactions);

document.getElementById("clear-all").addEventListener("click", () => {
  if (transactions.length === 0) {
    showToast("There are no transactions to clear.");
    return;
  }

  const confirmed = window.confirm("Delete all transactions? This cannot be undone.");
  if (!confirmed) return;

  transactions = [];
  saveTransactions();
  updateSummary();
  renderTransactions();
  showToast("All transactions cleared.");
});

document.getElementById("top-add-button").addEventListener("click", () => {
  document.getElementById("add-transaction").scrollIntoView({ behavior: "smooth" });
  descriptionInput.focus({ preventScroll: true });
});

// Initial page render.
updateSummary();
renderTransactions();
