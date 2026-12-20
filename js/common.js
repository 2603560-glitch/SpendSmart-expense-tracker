// Shared code used by every page: categories, saved data and small helpers.

var STORAGE_KEY = "spendSmartData";

var CATEGORIES = [
  { name: "Food",          icon: "\uD83C\uDF54", color: "#f97316" },
  { name: "Transport",     icon: "\uD83D\uDE8C", color: "#3b82f6" },
  { name: "Books",         icon: "\uD83D\uDCDA", color: "#8b5cf6" },
  { name: "Entertainment", icon: "\uD83C\uDFAC", color: "#ec4899" },
  { name: "Health",        icon: "\uD83D\uDC8A", color: "#10b981" },
  { name: "Other",         icon: "\uD83E\uDDFE", color: "#64748b" }
];

function findCategory(name) {
  for (var i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].name === name) return CATEGORIES[i];
  }
  return CATEGORIES[CATEGORIES.length - 1];
}

function pad(n) { return n < 10 ? "0" + n : "" + n; }

// Returns a date as "YYYY-MM-DD", n days before today
function daysAgo(n) {
  var d = new Date();
  d.setDate(d.getDate() - n);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function money(n) {
  return "Rs " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function formatDate(str) {
  var p = str.split("-");
  var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return p[2] + " " + months[Number(p[1]) - 1] + " " + p[0];
}

function totalOf(list) {
  return list.reduce(function (sum, e) { return sum + e.amount; }, 0);
}

// Sample data only (no real personal information)
function sampleData() {
  return {
    budget: 10000,
    nextId: 8,
    expenses: [
      { id: 1, name: "Canteen lunch",     amount: 350,  category: "Food",          date: daysAgo(0) },
      { id: 2, name: "Bus fare",          amount: 120,  category: "Transport",     date: daysAgo(1) },
      { id: 3, name: "Programming book",  amount: 1800, category: "Books",         date: daysAgo(2) },
      { id: 4, name: "Movie ticket",      amount: 700,  category: "Entertainment", date: daysAgo(4) },
      { id: 5, name: "Pharmacy",          amount: 450,  category: "Health",        date: daysAgo(5) },
      { id: 6, name: "Groceries",         amount: 1250, category: "Food",          date: daysAgo(7) },
      { id: 7, name: "Ride to university",amount: 300,  category: "Transport",     date: daysAgo(9) }
    ]
  };
}

// localStorage can fail (private mode), so every access is in try/catch
function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.expenses) && typeof data.budget === "number") {
        return data;
      }
    }
  } catch (e) {}
  return sampleData();
}

function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

// Marks the current page's link in the navbar as active
document.addEventListener("DOMContentLoaded", function () {
  var page = location.pathname.split("/").pop() || "index.html";
  var links = document.querySelectorAll(".app-nav .nav-link");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") === page) {
      links[i].classList.add("active");
      links[i].setAttribute("aria-current", "page");
    }
  }
});
