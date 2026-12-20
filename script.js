const ROWS = ["A", "B", "C", "D", "E", "F"];
const COLS = 8;
const MAX_SELECT = 4;
const PRICES = { 一般: 1800, 学生: 1300, シニア: 1200 };
const DEFAULT_CATEGORY = "一般";
const STORAGE_KEY = "reservedSeats";
const INITIAL_RESERVED = ["B3", "B4", "D2", "D3", "E1", "E4", "F5", "F6"];
const HOLD_SECONDS = 120;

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
let timerId = null;
let deadline = 0;

function formatYen(amount) {
  return amount.toLocaleString("ja-JP") + "円";
}

function formatTime(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return mm + ":" + ss;
}

function getTimerElement() {
  let timer = document.getElementById("timer");
  if (!timer) {
    timer = document.createElement("p");
    timer.id = "timer";
    timer.className = "timer";
    timer.setAttribute("role", "timer");
    document.getElementById("message").before(timer);
  }
  return timer;
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  const timer = document.getElementById("timer");
  if (timer) timer.remove();
}

function onTimeUp() {
  stopTimer();
  selected.forEach((s) => {
    document
      .querySelector('.seat[data-seat="' + s.id + '"]')
      .classList.replace("selected", "available");
  });
  selected.length = 0;
  renderSelection();
  document.getElementById("message").textContent = "時間切れです。選び直してください";
}

function updateTimer() {
  const remaining = Math.ceil((deadline - Date.now()) / 1000);
  if (remaining <= 0) {
    onTimeUp();
    return;
  }
  getTimerElement().textContent = "残り " + formatTime(remaining);
}

function startTimer() {
  deadline = Date.now() + HOLD_SECONDS * 1000;
  updateTimer();
  timerId = setInterval(updateTimer, 1000);
}

function isBlocked(row, col, includeSelected) {
  if (col < 1 || col > COLS) return true;
  const id = row + col;
  const seat = document.querySelector('.seat[data-seat="' + id + '"]');
  if (seat.classList.contains("reserved")) return true;
  return includeSelected && selected.some((s) => s.id === id);
}

function findIsolatedSeats() {
  const isolated = [];
  ROWS.forEach((row) => {
    for (let c = 1; c <= COLS; c++) {
      const id = row + c;
      const seat = document.querySelector('.seat[data-seat="' + id + '"]');
      if (seat.classList.contains("reserved") || selected.some((s) => s.id === id)) continue;

      const isolatedNow = isBlocked(row, c - 1, true) && isBlocked(row, c + 1, true);
      const isolatedBefore = isBlocked(row, c - 1, false) && isBlocked(row, c + 1, false);
      if (isolatedNow && !isolatedBefore) isolated.push(id);
    }
  });
  return isolated;
}

function getWarningElement() {
  let warning = document.getElementById("isolation-warning");
  if (!warning) {
    warning = document.createElement("p");
    warning.id = "isolation-warning";
    warning.className = "isolation-warning";
    warning.setAttribute("role", "alert");
    document.getElementById("message").before(warning);
  }
  return warning;
}

function renderIsolation() {
  document.querySelectorAll(".seat.isolated").forEach((seat) => seat.classList.remove("isolated"));
  const isolated = findIsolatedSeats();
  isolated.forEach((id) => {
    document.querySelector('.seat[data-seat="' + id + '"]').classList.add("isolated");
  });

  const warning = document.getElementById("isolation-warning");
  if (isolated.length === 0) {
    if (warning) warning.remove();
    return false;
  }
  getWarningElement().textContent =
    "孤立席ができるため予約できません：" + isolated.join(", ") + "（席を足すか、選び直してください）";
  return true;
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
  const hasIsolated = renderIsolation();
  document.getElementById("reserve-button").disabled = selected.length === 0 || hasIsolated;
}

function onReserve() {
  if (selected.length === 0 || findIsolatedSeats().length > 0) return;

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
  stopTimer();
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
  if (selected.length === 0) {
    stopTimer();
  } else if (timerId === null) {
    startTimer();
  }
  renderSelection();
}

renderSeatMap(loadReserved());
document.getElementById("seat-map").addEventListener("click", onSeatClick);
document.getElementById("selected-list").addEventListener("change", onCategoryChange);
document.getElementById("reserve-button").addEventListener("click", onReserve);
