// Home page: shows a live summary using the data saved by the tracker.
document.addEventListener("DOMContentLoaded", function () {
  var state = loadState();
  var spent = totalOf(state.expenses);

  document.getElementById("homeBudget").textContent = money(state.budget);
  document.getElementById("homeSpent").textContent = money(spent);

  var remaining = state.budget - spent;
  var remEl = document.getElementById("homeRemaining");
  remEl.textContent = money(remaining);
  remEl.style.color = remaining < 0 ? "var(--bad)" : "var(--good)";

  // Find the category with the highest total
  var totals = {};
  state.expenses.forEach(function (e) { totals[e.category] = (totals[e.category] || 0) + e.amount; });
  var top = "None yet", best = 0;
  for (var name in totals) {
    if (totals[name] > best) { best = totals[name]; top = findCategory(name).icon + " " + name; }
  }
  document.getElementById("homeTop").textContent = top;
});
