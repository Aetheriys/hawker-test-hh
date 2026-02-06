document.addEventListener("DOMContentLoaded", () => {
  setFooterYear();
  renderSeatingRows();
});

/** Set footer year */
function setFooterYear() {
  const yearEl = document.getElementById("year");
  if (!yearEl) return;
  yearEl.textContent = new Date().getFullYear();
}

/** Render seating rows into #seatingRows */
function renderSeatingRows() {
  const seatingRowsEl = document.getElementById("seatingRows");
  if (!seatingRowsEl) return;

  seatingRowsEl.innerHTML = "";

  const layout = getRowLayout();
  const seatsPerRow = 16;

  layout.forEach((type) => {
    seatingRowsEl.appendChild(buildSeatRow(type, seatsPerRow));
  });
}

/** Return seat row types (bookable/free) */
function getRowLayout() {
  return [
    "bookable",
    "bookable",
    "free",
    "free",
    "free",
    "free",
    "free",
    "free",
    "bookable",
    "bookable",
  ];
}

/** Build a single row of seats */
function buildSeatRow(type, seatsPerRow) {
  const row = document.createElement("div");
  row.className = "seat-row";

  for (let i = 0; i < seatsPerRow; i++) {
    row.appendChild(buildSeat(type));
  }

  return row;
}

/** Build one seat span element */
function buildSeat(type) {
  const seat = document.createElement("span");
  seat.className = `seat ${type}`;
  return seat;
}
