import { SEATING } from "./config.js";

/**
 * Renders the compact interactive 2D rectangular seat map inside the left panel.
 * Uses the exact same seat objects, IDs, rows, and availability status as the 3D scene
 * (single source of truth from buildSeats()).
 */
export function createSeatMap2D(containerEl, seats, callbacks = {}) {
  const { onSelect, onHover } = callbacks;
  const buttonsById = new Map();

  containerEl.innerHTML = "";

  // Group seats by row using the canonical row order from config
  const seatsByRow = new Map();
  SEATING.rows.forEach((row) => seatsByRow.set(row, []));
  seats.seatList.forEach((seat) => {
    if (seatsByRow.has(seat.row)) {
      seatsByRow.get(seat.row).push(seat);
    }
  });

  const leftWingEnd = SEATING.leftWingCount;
  const centerBlockEnd = SEATING.leftWingCount + SEATING.centerBlockCount;

  const grid = document.createElement("div");
  grid.className = "seat-map-grid";
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "2D auditorium seating chart");

  SEATING.rows.forEach((rowLetter) => {
    const rowSeats = (seatsByRow.get(rowLetter) || []).slice().sort((a, b) => a.number - b.number);
    const rowEl = document.createElement("div");
    rowEl.className = "seat-map-row";
    rowEl.dataset.row = rowLetter;

    const labelLeft = document.createElement("span");
    labelLeft.className = "seat-row-label";
    labelLeft.textContent = rowLetter;
    labelLeft.setAttribute("aria-hidden", "true");
    rowEl.appendChild(labelLeft);

    const blocksWrap = document.createElement("div");
    blocksWrap.className = "seat-row-blocks";

    // Build Left Wing, Center Block, Right Wing separated by clean aisles
    const leftGroup = createSeatBlock("left-wing");
    const centerGroup = createSeatBlock("center-block");
    const rightGroup = createSeatBlock("right-wing");

    rowSeats.forEach((seat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seat-btn";
      btn.dataset.seatId = seat.id;
      btn.textContent = String(seat.number);

      if (seat.status === "unavailable") {
        btn.classList.add("unavailable");
        btn.disabled = true;
        btn.setAttribute("aria-disabled", "true");
        btn.setAttribute("aria-label", `Row ${seat.row} Seat ${seat.number} — Unavailable`);
        btn.title = `Row ${seat.row} · Seat ${seat.number} (Unavailable)`;
      } else {
        btn.classList.add("available");
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", `Row ${seat.row} Seat ${seat.number} — Available`);
        btn.title = `Row ${seat.row} · Seat ${seat.number} (${seat.section})`;

        btn.addEventListener("click", () => {
          if (onSelect) onSelect(seat.id);
        });
        btn.addEventListener("pointerenter", () => {
          if (onHover) onHover(seat.id);
        });
        btn.addEventListener("pointerleave", () => {
          if (onHover) onHover(null);
        });
      }

      buttonsById.set(seat.id, btn);

      if (seat.number <= leftWingEnd) leftGroup.appendChild(btn);
      else if (seat.number <= centerBlockEnd) centerGroup.appendChild(btn);
      else rightGroup.appendChild(btn);
    });

    blocksWrap.appendChild(leftGroup);
    blocksWrap.appendChild(createAisleSpacer());
    blocksWrap.appendChild(centerGroup);
    blocksWrap.appendChild(createAisleSpacer());
    blocksWrap.appendChild(rightGroup);

    rowEl.appendChild(blocksWrap);

    const labelRight = document.createElement("span");
    labelRight.className = "seat-row-label";
    labelRight.textContent = rowLetter;
    labelRight.setAttribute("aria-hidden", "true");
    rowEl.appendChild(labelRight);

    grid.appendChild(rowEl);
  });

  containerEl.appendChild(grid);

  let selectedId = null;
  let hoveredId = null;

  function setSelectedSeat(seatId) {
    if (selectedId === seatId) return;
    if (selectedId && buttonsById.has(selectedId)) {
      const prevBtn = buttonsById.get(selectedId);
      prevBtn.classList.remove("selected");
      prevBtn.setAttribute("aria-pressed", "false");
    }
    selectedId = seatId;
    if (selectedId && buttonsById.has(selectedId)) {
      const nextBtn = buttonsById.get(selectedId);
      nextBtn.classList.add("selected");
      nextBtn.setAttribute("aria-pressed", "true");
    }
  }

  function setHoveredSeat(seatId) {
    if (hoveredId === seatId) return;
    if (hoveredId && buttonsById.has(hoveredId)) {
      buttonsById.get(hoveredId).classList.remove("hovered");
    }
    hoveredId = seatId;
    if (hoveredId && buttonsById.has(hoveredId)) {
      buttonsById.get(hoveredId).classList.add("hovered");
    }
  }

  return {
    setSelectedSeat,
    setHoveredSeat,
    getButton: (seatId) => buttonsById.get(seatId) || null,
    dispose: () => {
      containerEl.innerHTML = "";
      buttonsById.clear();
    },
  };
}

function createSeatBlock(name) {
  const block = document.createElement("div");
  block.className = `seat-block ${name}`;
  return block;
}

function createAisleSpacer() {
  const spacer = document.createElement("span");
  spacer.className = "seat-aisle-spacer";
  spacer.setAttribute("aria-hidden", "true");
  return spacer;
}

