const ROWS = ["A", "B", "C", "D", "E", "F"];
const COLS = 8;
const MAX_SELECT = 4;
const PRICES = { 一般: 1800, 学生: 1300, シニア: 1200 };
const DEFAULT_CATEGORY = "一般";
const STORAGE_KEY = "reservedSeats";
const INITIAL_RESERVED = ["B3", "B4", "D2", "D3", "E1", "E4", "F5", "F6"];

function loadReserved() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_RESERVED));
    return INITIAL_RESERVED;
  }
  return JSON.parse(saved);
}

function renderSeatMap(reserved) {
  const map = document.getElementById("seat-map");

  map.appendChild(document.createElement("span"));
  for (let c = 1; c <= COLS; c++) {
    const label = document.createElement("span");
    label.className = "col-label";
    label.textContent = c;
    map.appendChild(label);
  }

  ROWS.forEach((row) => {
    const rowLabel = document.createElement("span");
    rowLabel.className = "row-label";
    rowLabel.textContent = row;
    map.appendChild(rowLabel);

    for (let c = 1; c <= COLS; c++) {
      const id = row + c;
      const seat = document.createElement("div");
      seat.className = "seat " + (reserved.includes(id) ? "reserved" : "available");
      seat.dataset.seat = id;
      seat.textContent = id;
      map.appendChild(seat);
    }
  });
}

const selected = [];

function formatYen(amount) {
  return amount.toLocaleString("ja-JP") + "円";
}

function renderSelection() {
  const list = document.getElementById("selected-list");
  list.replaceChildren();
  selected.forEach((item) => {
    const li = document.createElement("li");

    const id = document.createElement("span");
    id.className = "seat-id";
    id.textContent = item.id;

    const select = document.createElement("select");
    select.dataset.seat = item.id;
    select.setAttribute("aria-label", item.id + "の料金区分");
    Object.keys(PRICES).forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      option.selected = name === item.category;
      select.appendChild(option);
    });

    const price = document.createElement("span");
    price.className = "seat-price";
    price.textContent = formatYen(PRICES[item.category]);

    li.append(id, select, price);
    list.appendChild(li);
  });

  document.getElementById("selected-empty").textContent = selected.length > 0 ? "" : "なし";
  document.getElementById("selected-count").textContent =
    selected.length + " / " + MAX_SELECT;
  document.getElementById("total-price").textContent = formatYen(
    selected.reduce((sum, item) => sum + PRICES[item.category], 0)
  );
  document.getElementById("reserve-button").disabled = selected.length === 0;
}

function onReserve() {
  if (selected.length === 0) return;

  const items = selected.map((s) => s.id + "（" + s.category + "）").join(", ");
  const total = selected.reduce((sum, s) => sum + PRICES[s.category], 0);

  const reserved = loadReserved();
  selected.forEach((s) => {
    reserved.push(s.id);
    const seat = document.querySelector('.seat[data-seat="' + s.id + '"]');
    seat.className = "seat reserved";
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reserved));

  selected.length = 0;
  renderSelection();
  document.getElementById("selection-details").hidden = true;
  document.getElementById("message").textContent = "";
  document.getElementById("result").textContent =
    "予約しました：" + items + "　合計 " + formatYen(total);
}

function onCategoryChange(event) {
  const select = event.target.closest("select[data-seat]");
  if (!select) return;
  const item = selected.find((s) => s.id === select.dataset.seat);
  item.category = select.value;
  renderSelection();
}

function onSeatClick(event) {
  const seat = event.target.closest(".seat");
  if (!seat || seat.classList.contains("reserved")) return;

  const id = seat.dataset.seat;
  const message = document.getElementById("message");
  message.textContent = "";
  document.getElementById("result").textContent = "";
  document.getElementById("selection-details").hidden = false;

  const index = selected.findIndex((s) => s.id === id);
  if (index >= 0) {
    selected.splice(index, 1);
    seat.classList.replace("selected", "available");
  } else if (selected.length >= MAX_SELECT) {
    message.textContent = "1回で選べるのは4席までです";
    return;
  } else {
    selected.push({ id, category: DEFAULT_CATEGORY });
    seat.classList.replace("available", "selected");
  }
  renderSelection();
}

renderSeatMap(loadReserved());
document.getElementById("seat-map").addEventListener("click", onSeatClick);
document.getElementById("selected-list").addEventListener("change", onCategoryChange);
document.getElementById("reserve-button").addEventListener("click", onReserve);
