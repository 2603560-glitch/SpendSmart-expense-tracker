// Tracker page logic.
// Each expense is an object: { id, name, amount, category, date }

var state = loadState();      // { budget, nextId, expenses: [...] }
var editingId = null;         // id of the expense being edited (null = adding new)
var lastDeleted = null;       // remembered for the Undo button

function $(id) { return document.getElementById(id); }

// ---------- small helpers ----------
function showError(inputEl, errorEl, message) {
  inputEl.classList.add("is-invalid");
  errorEl.textContent = message;
  errorEl.style.display = "block";
}

function clearError(inputEl, errorEl) {
  inputEl.classList.remove("is-invalid");
  errorEl.textContent = "";
  errorEl.style.display = "none";
}

function commit() {
  saveState(state);
  render();
}

// Toast message with an optional Undo button
var undoAction = null;
function showToast(message, undoFn) {
  $("toastText").textContent = message;
  undoAction = undoFn || null;
  $("undoBtn").classList.toggle("d-none", !undoFn);
  bootstrap.Toast.getOrCreateInstance($("appToast")).show();
}

// ---------- FEATURE 1: add, edit, delete (with validation) ----------
function validateExpenseForm() {
  var nameEl = $("nameInput"), amountEl = $("amountInput");
  var dateEl = $("dateInput"), catEl = $("categoryInput");
  var name = nameEl.value.trim();
  var amountText = amountEl.value.trim();
  var amount = Number(amountText);
  var ok = true;

  clearError(nameEl, $("nameError"));
  clearError(amountEl, $("amountError"));
  clearError(dateEl, $("dateError"));
  clearError(catEl, $("categoryError"));

  if (name === "") {
    showError(nameEl, $("nameError"), "Please enter a description."); ok = false;
  } else if (name.length < 2) {
    showError(nameEl, $("nameError"), "Description must be at least 2 characters."); ok = false;
  }

  if (amountText === "") {
    showError(amountEl, $("amountError"), "Please enter an amount."); ok = false;
  } else if (isNaN(amount) || !isFinite(amount)) {
    showError(amountEl, $("amountError"), "Amount must be a number."); ok = false;
  } else if (amount <= 0) {
    showError(amountEl, $("amountError"), "Amount must be more than 0."); ok = false;
  } else if (amount > 1000000) {
    showError(amountEl, $("amountError"), "Amount is too large (max 1,000,000)."); ok = false;
  }

  if (dateEl.value === "") {
    showError(dateEl, $("dateError"), "Please pick a date."); ok = false;
  } else if (dateEl.value > daysAgo(0)) {
    showError(dateEl, $("dateError"), "Date cannot be in the future."); ok = false;
  }

  if (catEl.value === "") {
    showError(catEl, $("categoryError"), "Please choose a category."); ok = false;
  }

  if (!ok) return null;
  return {
    name: name,
    amount: Math.round(amount * 100) / 100,
    category: catEl.value,
    date: dateEl.value
  };
}

function submitExpense(event) {
  event.preventDefault();
  var data = validateExpenseForm();
  if (!data) return;

  if (editingId === null) {
    data.id = state.nextId++;
    state.expenses.push(data);
    showToast("Expense added.");
  } else {
    for (var i = 0; i < state.expenses.length; i++) {
      if (state.expenses[i].id === editingId) {
        data.id = editingId;
        state.expenses[i] = data;
      }
    }
    showToast("Expense updated.");
  }
  stopEditing();
  commit();
}

function startEditing(expense) {
  editingId = expense.id;
  $("nameInput").value = expense.name;
  $("amountInput").value = expense.amount;
  $("dateInput").value = expense.date;
  $("categoryInput").value = expense.category;
  $("formTitle").textContent = "\u270F\uFE0F Edit expense";
  $("submitBtn").textContent = "Save changes";
  $("cancelEditBtn").classList.remove("d-none");
  $("formCard").scrollIntoView({ behavior: "smooth", block: "center" });
  $("nameInput").focus();
}

function stopEditing() {
  editingId = null;
  $("expenseForm").reset();
  $("dateInput").value = daysAgo(0);
  ["name", "amount", "date", "category"].forEach(function (f) {
    clearError($(f + "Input"), $(f + "Error"));
  });
  $("formTitle").textContent = "\u2795 Add expense";
  $("submitBtn").textContent = "Add expense";
  $("cancelEditBtn").classList.add("d-none");
}

function deleteExpense(id) {
  var index = -1;
  for (var i = 0; i < state.expenses.length; i++) {
    if (state.expenses[i].id === id) index = i;
  }
  if (index === -1) return;

  var removed = state.expenses.splice(index, 1)[0];
  lastDeleted = { expense: removed, index: index };
  if (editingId === id) stopEditing();
  commit();

  showToast("Deleted \"" + removed.name + "\".", function () {
    state.expenses.splice(lastDeleted.index, 0, lastDeleted.expense);
    lastDeleted = null;
    commit();
  });
}

// ---------- FEATURE 2: budget, total and remaining ----------
function setBudget(event) {
  event.preventDefault();
  var el = $("budgetInput");
  var text = el.value.trim();
  var value = Number(text);
  clearError(el, $("budgetError"));

  if (text === "") { showError(el, $("budgetError"), "Please enter a budget."); return; }
  if (isNaN(value) || !isFinite(value)) { showError(el, $("budgetError"), "Budget must be a number."); return; }
  if (value <= 0) { showError(el, $("budgetError"), "Budget must be more than 0."); return; }
  if (value > 100000000) { showError(el, $("budgetError"), "Budget is too large."); return; }

  state.budget = value;
  el.value = "";
  commit();
  showToast("Budget set to " + money(value) + ".");
}

function renderSummary() {
  var total = totalOf(state.expenses);
  var remaining = state.budget - total;
  var percent = state.budget > 0 ? Math.round((total / state.budget) * 100) : 0;
  var bar = $("budgetBar");

  $("budgetValue").textContent = money(state.budget);
  $("totalValue").textContent = money(total);
  $("remainingValue").textContent = money(remaining);
  $("remainingValue").style.color = remaining < 0 ? "var(--bad)" : "var(--good)";

  bar.style.width = Math.min(percent, 100) + "%";
  bar.textContent = percent + "%";
  bar.style.background = percent > 100 ? "var(--bad)" : percent >= 80 ? "var(--warn)" : "var(--good)";
  bar.style.color = percent >= 80 && percent <= 100 ? "#1c2038" : "#fff";
  bar.parentElement.setAttribute("aria-valuenow", Math.min(percent, 100));

  var msg = $("budgetMessage");
  if (state.budget <= 0) {
    msg.textContent = "Set a budget to see your remaining amount.";
    msg.style.color = "var(--muted)";
  } else if (remaining < 0) {
    msg.textContent = "\u26A0\uFE0F Over budget by " + money(-remaining) + "!";
    msg.style.color = "var(--bad)";
  } else if (percent >= 80) {
    msg.textContent = "Careful: you have used " + percent + "% of your budget.";
    msg.style.color = "var(--warn)";
  } else {
    msg.textContent = "\u2705 You are within budget.";
    msg.style.color = "var(--good)";
  }
}

// ---------- FEATURE 3: search, filter and sort ----------
function getVisibleExpenses() {
  var query = $("searchInput").value.trim().toLowerCase();
  var filter = $("filterSelect").value;
  var sort = $("sortSelect").value;

  var list = state.expenses.filter(function (e) {
    var matchesCategory = filter === "All" || e.category === filter;
    var matchesSearch = query === "" || e.name.toLowerCase().indexOf(query) !== -1;
    return matchesCategory && matchesSearch;
  });

  list.sort(function (a, b) {
    if (sort === "high") return b.amount - a.amount;
    if (sort === "low") return a.amount - b.amount;
    if (sort === "oldest") return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id;
    return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; // newest first
  });
  return list;
}

function makeEl(tag, className, text) {
  var el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text; // textContent keeps user text safe
  return el;
}

function renderList() {
  var list = getVisibleExpenses();
  var body = $("expenseBody");
  body.textContent = "";

  list.forEach(function (e) {
    var cat = findCategory(e.category);
    var tr = document.createElement("tr");

    var tdName = document.createElement("td");
    tdName.appendChild(makeEl("div", "fw-semibold", e.name));
    tdName.appendChild(makeEl("div", "exp-date", formatDate(e.date)));
    // On phones the category is shown under the name (the Category column is hidden)
    var smallPill = makeEl("span", "cat-pill d-sm-none mt-1", cat.icon + " " + cat.name);
    smallPill.style.background = cat.color;
    tdName.appendChild(smallPill);
    tr.appendChild(tdName);

    var tdCat = document.createElement("td");
    tdCat.className = "d-none d-sm-table-cell";
    var pill = makeEl("span", "cat-pill", cat.icon + " " + cat.name);
    pill.style.background = cat.color;
    tdCat.appendChild(pill);
    tr.appendChild(tdCat);

    tr.appendChild(makeEl("td", "text-end fw-bold amount-cell", money(e.amount)));

    var tdAct = makeEl("td", "text-end action-cell");
    var editBtn = makeEl("button", "icon-btn me-1", "\u270F\uFE0F");
    editBtn.type = "button";
    editBtn.title = "Edit " + e.name;
    editBtn.setAttribute("aria-label", "Edit " + e.name);
    editBtn.addEventListener("click", function () { startEditing(e); });
    var delBtn = makeEl("button", "icon-btn danger", "\uD83D\uDDD1\uFE0F");
    delBtn.type = "button";
    delBtn.title = "Delete " + e.name;
    delBtn.setAttribute("aria-label", "Delete " + e.name);
    delBtn.addEventListener("click", function () { deleteExpense(e.id); });
    tdAct.appendChild(editBtn);
    tdAct.appendChild(delBtn);
    tr.appendChild(tdAct);

    body.appendChild(tr);
  });

  var empty = $("emptyMessage");
  if (list.length === 0) {
    empty.classList.remove("d-none");
    empty.textContent = "";
    empty.appendChild(makeEl("div", "big", state.expenses.length === 0 ? "\uD83D\uDCED" : "\uD83D\uDD0D"));
    empty.appendChild(makeEl("div", "", state.expenses.length === 0
      ? "No expenses yet. Add your first expense using the form."
      : "No expenses match your search or filter."));
  } else {
    empty.classList.add("d-none");
  }

  $("countBadge").textContent = list.length;
  $("shownTotal").textContent = money(totalOf(list));
}

// ---------- Spending breakdown (donut chart) ----------
function renderChart() {
  var total = totalOf(state.expenses);
  var legend = $("legend");
  legend.textContent = "";
  $("donutTotal").textContent = money(total);

  var parts = [];
  CATEGORIES.forEach(function (c) {
    var sum = totalOf(state.expenses.filter(function (e) { return e.category === c.name; }));
    if (sum > 0) parts.push({ cat: c, sum: sum });
  });
  parts.sort(function (a, b) { return b.sum - a.sum; });

  if (parts.length === 0) {
    $("donut").style.background = "";
    legend.appendChild(makeEl("p", "text-muted mb-0", "Add some expenses to see the chart."));
    return;
  }

  // Build a conic-gradient like: color1 0% 40%, color2 40% 70%, ...
  var stops = [], start = 0;
  parts.forEach(function (p) {
    var share = (p.sum / total) * 100;
    stops.push(p.cat.color + " " + start + "% " + (start + share) + "%");
    start += share;

    var row = makeEl("div", "legend-row");
    var dot = makeEl("span", "legend-dot");
    dot.style.background = p.cat.color;
    row.appendChild(dot);
    row.appendChild(makeEl("span", "flex-grow-1", p.cat.icon + " " + p.cat.name));
    row.appendChild(makeEl("span", "text-muted small", Math.round(share) + "%"));
    row.appendChild(makeEl("span", "fw-bold", money(p.sum)));
    legend.appendChild(row);
  });
  $("donut").style.background = "conic-gradient(" + stops.join(", ") + ")";
}

// ---------- Export to CSV ----------
function csvCell(value) {
  var text = String(value);
  if (/^[=+\-@]/.test(text)) text = "'" + text; // stops spreadsheet formula tricks
  return "\"" + text.replace(/"/g, "\"\"") + "\"";
}

function exportCsv() {
  var list = getVisibleExpenses();
  if (list.length === 0) { showToast("Nothing to export yet."); return; }

  var lines = ["Date,Description,Category,Amount"];
  list.forEach(function (e) {
    lines.push([csvCell(e.date), csvCell(e.name), csvCell(e.category), e.amount].join(","));
  });

  var blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "expenses.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("Exported " + list.length + " expense(s) to CSV.");
}

function resetSample() {
  if (confirm("Replace all data with the sample data?")) {
    state = sampleData();
    stopEditing();
    $("searchInput").value = "";
    $("filterSelect").value = "All";
    commit();
    showToast("Sample data restored.");
  }
}

function render() {
  renderSummary();
  renderList();
  renderChart();
}

// ---------- start ----------
document.addEventListener("DOMContentLoaded", function () {
  $("dateInput").max = daysAgo(0);
  $("dateInput").value = daysAgo(0);
  $("expenseForm").addEventListener("submit", submitExpense);
  $("budgetForm").addEventListener("submit", setBudget);
  $("cancelEditBtn").addEventListener("click", stopEditing);
  $("searchInput").addEventListener("input", renderList);
  $("filterSelect").addEventListener("change", renderList);
  $("sortSelect").addEventListener("change", renderList);
  $("exportBtn").addEventListener("click", exportCsv);
  $("resetBtn").addEventListener("click", resetSample);
  $("undoBtn").addEventListener("click", function () {
    if (undoAction) undoAction();
    undoAction = null;
    bootstrap.Toast.getOrCreateInstance($("appToast")).hide();
  });
  render();
});
