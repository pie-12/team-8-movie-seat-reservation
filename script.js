const ROWS = ["A", "B", "C", "D", "E", "F"];
const COLS = 8;
const MAX_SELECT = 4;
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

function renderSelection() {
  document.getElementById("selected-list").textContent =
    selected.length > 0 ? selected.join(", ") : "なし";
  document.getElementById("selected-count").textContent =
    selected.length + " / " + MAX_SELECT;
}

function onSeatClick(event) {
  const seat = event.target.closest(".seat");
  if (!seat || seat.classList.contains("reserved")) return;

  const id = seat.dataset.seat;
  const message = document.getElementById("message");
  message.textContent = "";

  const index = selected.indexOf(id);
  if (index >= 0) {
    selected.splice(index, 1);
    seat.classList.replace("selected", "available");
  } else if (selected.length >= MAX_SELECT) {
    message.textContent = "1回で選べるのは4席までです";
    return;
  } else {
    selected.push(id);
    seat.classList.replace("available", "selected");
  }
  renderSelection();
}

renderSeatMap(loadReserved());
document.getElementById("seat-map").addEventListener("click", onSeatClick);
