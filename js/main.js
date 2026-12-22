import * as THREE from "three";
import { DEFAULT_SELECTED_SEAT } from "./config.js";
import { createAnimatedScreenTexture } from "./textures.js";
import { buildAuditorium } from "./auditorium.js";
import { buildSeats } from "./seats.js";
import { createSeatMap2D } from "./seatMap2d.js";
import { createCameraController } from "./cameraController.js";

// Loader bridge created in index.html (with safe no-op fallback)
const loader = window.__CINEMA_LOADER__ || {
  setProgress: () => {},
  showError: (title, summary, detail) => {
    console.error("[Lumina Cinema]", title, summary, detail);
  },
  hide: () => {
    const el = document.getElementById("loading-overlay");
    if (el) el.classList.add("hidden");
  },
  setRetryHandler: () => {},
};

// DOM References
const canvasContainer = document.getElementById("canvas-container");
const seatMapContainer = document.getElementById("seat-map-2d");
const modeIndicator = document.getElementById("mode-indicator");
const modeLabel = document.getElementById("mode-label");
const interactionHint = document.getElementById("interaction-hint");
const selectionNotice = document.getElementById("selection-notice");
const tooltip = document.getElementById("seat-tooltip");
const tooltipSeat = document.getElementById("tooltip-seat");
const tooltipStatus = document.getElementById("tooltip-status");
const tooltipDist = document.getElementById("tooltip-dist");

const selectedSeatHeading = document.getElementById("selected-seat-heading");
const selectedStatusPill = document.getElementById("selected-status-pill");
const detailRow = document.getElementById("detail-row");
const detailNumber = document.getElementById("detail-number");
const detailSection = document.getElementById("detail-section");
const detailDistance = document.getElementById("detail-distance");
const detailAngle = document.getElementById("detail-angle");
const detailSightline = document.getElementById("detail-sightline");
const capacitySummary = document.getElementById("capacity-summary");

const btnViewSeat = document.getElementById("btn-view-seat");
const btnBackAuditorium = document.getElementById("btn-back-auditorium");
const btnResetCamera = document.getElementById("btn-reset-camera");

let activeApp = null;
let noticeTimer = null;

const DRAG_THRESHOLD_PX = 6;

// Bind static UI buttons once
btnViewSeat.addEventListener("click", () => {
  if (!activeApp) return;
  const seat = activeApp.seats.getSelectedSeat();
  if (!seat) return;
  activeApp.cameraController.moveToSeat(seat);
  hideTooltip();
});

btnBackAuditorium.addEventListener("click", () => {
  if (!activeApp) return;
  activeApp.cameraController.moveToOverview();
});

btnResetCamera.addEventListener("click", () => {
  if (!activeApp) return;
  activeApp.cameraController.resetCamera();
});

window.addEventListener("keydown", (event) => {
  if (!activeApp) return;
  if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") return;

  if (event.key === "Escape") {
    activeApp.cameraController.moveToOverview();
  } else if (event.key === "r" || event.key === "R") {
    activeApp.cameraController.resetCamera();
  } else if (event.key === "Enter" || event.key === "v" || event.key === "V") {
    const seat = activeApp.seats.getSelectedSeat();
    if (seat) activeApp.cameraController.moveToSeat(seat);
  }
});

window.addEventListener("beforeunload", () => {
  disposeActiveApp();
});

loader.setRetryHandler(() => {
  disposeActiveApp();
  initApp();
});

initApp();

function yieldToPaint() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function getViewportSize() {
  const width = canvasContainer.clientWidth || window.innerWidth || 0;
  const height = canvasContainer.clientHeight || window.innerHeight || 0;
  return { width, height };
}

function checkWebGLSupport() {
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(
      testCanvas.getContext("webgl2") ||
      testCanvas.getContext("webgl") ||
      testCanvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

function showSelectionNotice(text) {
  if (!selectionNotice) return;
  selectionNotice.textContent = text;
  selectionNotice.classList.remove("hidden");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    selectionNotice.classList.add("hidden");
  }, 2200);
}

function disposeActiveApp() {
  if (!activeApp) return;
  if (activeApp.rafId !== null) {
    cancelAnimationFrame(activeApp.rafId);
  }
  activeApp.resizeObserver?.disconnect();
  window.removeEventListener("resize", activeApp.onResize);
  activeApp.cleanupPointerEvents();
  activeApp.seatMap2d?.dispose();
  activeApp.screenManager?.dispose();
  activeApp.auditorium?.dispose();
  activeApp.seats?.dispose();
  activeApp.cameraController?.dispose();
  if (activeApp.renderer) {
    activeApp.renderer.dispose();
    if (activeApp.renderer.domElement.parentNode === canvasContainer) {
      canvasContainer.removeChild(activeApp.renderer.domElement);
    }
  }
  activeApp = null;
}

/**
 * Step-by-step initialization with shared single-source seat synchronization
 * across the 2D seat map and 3D auditorium.
 */
async function initApp() {
  let stage = "Checking viewport & WebGL support";
  let renderer = null;
  let screenManager = null;
  let auditorium = null;
  let seats = null;
  let seatMap2d = null;
  let cameraController = null;
  let resizeObserver = null;

  try {
    loader.setProgress(12, "Checking viewport & WebGL support…");
    await yieldToPaint();

    const { width, height } = getViewportSize();
    if (width <= 0 || height <= 0) {
      throw new Error(`Invalid viewport dimensions (${width}×${height}).`);
    }
    if (!checkWebGLSupport()) {
      throw new Error("WebGL is unavailable or disabled in this browser.");
    }

    // Step 2: Renderer & Scene
    stage = "Initializing WebGL renderer";
    loader.setProgress(26, "Initializing WebGL renderer…");
    await yieldToPaint();

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    canvasContainer.innerHTML = "";
    canvasContainer.appendChild(renderer.domElement);

    renderer.domElement.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      console.error("[Lumina Cinema] WebGL context lost.");
      loader.showError(
        "Graphics Context Lost",
        "The browser interrupted the 3D WebGL context.",
        "Click Retry to rebuild Hall 01."
      );
    });

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070c);
    scene.fog = new THREE.FogExp2(0x070a12, 0.011);

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.08, 120);

    // Step 3: Movie Screen Display Texture
    stage = "Generating CinemaScope screen display";
    loader.setProgress(42, "Generating CinemaScope screen display…");
    await yieldToPaint();
    screenManager = createAnimatedScreenTexture();

    // Step 4: Auditorium Architecture
    stage = "Building 3D auditorium architecture";
    loader.setProgress(60, "Building 3D auditorium architecture…");
    await yieldToPaint();
    auditorium = buildAuditorium(scene, screenManager.texture);

    // Step 5: Shared ~440 IMAX Cinema Seats (InstancedMesh single source of truth)
    stage = "Building 440 IMAX seats & curved risers";
    loader.setProgress(76, "Building 440 IMAX seats & sightlines…");
    await yieldToPaint();
    seats = buildSeats(scene);

    // Step 6: Camera & 360° OrbitControls
    stage = "Configuring camera & 360° controls";
    loader.setProgress(86, "Configuring camera & 360° controls…");
    await yieldToPaint();
    cameraController = createCameraController(
      camera,
      renderer.domElement,
      (mode, seat) => updateModeUI(mode, seat)
    );

    // Unified selection handler shared by both 2D seat map & 3D raycasting
    function selectSeat(seatId, source = "3d") {
      const target = seats.seatsById.get(seatId);
      if (!target) return false;

      if (target.status === "unavailable") {
        showSelectionNotice(`Row ${target.row} · Seat ${target.number} is unavailable`);
        return false;
      }

      const selected = seats.setSelectedSeat(seatId);
      if (!selected) return false;

      seatMap2d.setSelectedSeat(selected.id);
      updateSeatPanel(selected, cameraController.getMode());

      // Keep seat view synced if user picks a new available seat while seated
      if (cameraController.getMode() === "seat") {
        cameraController.moveToSeat(selected);
        hideTooltip();
      } else if (source === "2d") {
        // Brief clean visual hint on hover/selection already updated in 3D
      }

      return true;
    }

    function setHoveredSeat(seatId) {
      seats.setHoveredSeat(seatId);
      seatMap2d.setHoveredSeat(seatId);
    }

    // Step 7: Build synchronized 2D Seat Map inside the left panel
    stage = "Building synchronized 2D seat map";
    loader.setProgress(92, "Building synchronized 2D seat map…");
    await yieldToPaint();
    seatMap2d = createSeatMap2D(seatMapContainer, seats, {
      onSelect: (seatId) => selectSeat(seatId, "2d"),
      onHover: (seatId) => setHoveredSeat(seatId),
    });

    // Populate capacity summary & initial synchronized selection (Row H · Seat 14)
    const stats = seats.getSeatStats();
    capacitySummary.textContent = `${stats.total} seats (reference layout) · ${stats.available} available · ${stats.unavailable} unavailable`;
    selectSeat(DEFAULT_SELECTED_SEAT, "init");

    // Raycasting & Drag-vs-Click State
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let pointerDown = false;
    const pointerDownPos = { x: 0, y: 0 };
    let pointerMoved = false;

    function updatePointerNDC(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function pickSeat(event) {
      updatePointerNDC(event);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(seats.raycastTargets, false);
      const activeSeatId =
        cameraController.getMode() === "seat"
          ? cameraController.getActiveSeat()?.id
          : null;

      for (let i = 0; i < hits.length; i++) {
        const hit = hits[i];
        const seat =
          typeof hit.instanceId === "number"
            ? seats.getSeatByInstanceId(hit.instanceId)
            : seats.seatsById.get(hit.object.userData?.seatId);
        if (!seat || seat.id === activeSeatId) continue;
        return seat;
      }
      return null;
    }

    function onPointerDown(event) {
      if (event.button !== 0) return;
      pointerDown = true;
      pointerMoved = false;
      pointerDownPos.x = event.clientX;
      pointerDownPos.y = event.clientY;
      canvasContainer.classList.add("dragging");
    }

    function onPointerMove(event) {
      if (pointerDown) {
        const dist = Math.hypot(
          event.clientX - pointerDownPos.x,
          event.clientY - pointerDownPos.y
        );
        if (dist >= DRAG_THRESHOLD_PX) {
          pointerMoved = true;
          hideTooltip();
          return;
        }
      }

      const hovered = pickSeat(event);
      if (hovered) {
        setHoveredSeat(hovered.id);
        if (!pointerDown) {
          canvasContainer.classList.toggle("pointer", hovered.status === "available");
        }
        showTooltip(hovered, event.clientX, event.clientY, seats.getSelectedSeat()?.id);
      } else {
        setHoveredSeat(null);
        canvasContainer.classList.remove("pointer");
        hideTooltip();
      }
    }

    function onPointerUp(event) {
      if (!pointerDown) return;
      pointerDown = false;
      canvasContainer.classList.remove("dragging");

      // Never change selected seat when dragging camera
      const dist = Math.hypot(
        event.clientX - pointerDownPos.x,
        event.clientY - pointerDownPos.y
      );
      if (pointerMoved || dist >= DRAG_THRESHOLD_PX) {
        return;
      }

      const picked = pickSeat(event);
      if (!picked) return;

      selectSeat(picked.id, "3d");
    }

    function onPointerLeave() {
      pointerDown = false;
      canvasContainer.classList.remove("dragging", "pointer");
      setHoveredSeat(null);
      hideTooltip();
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const cleanupPointerEvents = () => {
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
    };

    const onResize = () => {
      const size = getViewportSize();
      if (size.width <= 0 || size.height <= 0) return;
      camera.aspect = size.width / size.height;
      camera.updateProjectionMatrix();
      renderer.setSize(size.width, size.height);
    };
    window.addEventListener("resize", onResize);

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => onResize());
      resizeObserver.observe(canvasContainer);
    }

    // Step 8: Render first frame before hiding loading overlay
    stage = "Rendering first frame of Hall 01";
    loader.setProgress(97, "Rendering first frame of Hall 01…");
    await yieldToPaint();

    cameraController.update(0.016);
    renderer.render(scene, camera);

    const clock = new THREE.Clock();
    let screenFrameAccum = 0;

    const appState = {
      renderer,
      scene,
      camera,
      screenManager,
      auditorium,
      seats,
      seatMap2d,
      cameraController,
      resizeObserver,
      onResize,
      cleanupPointerEvents,
      rafId: null,
    };
    activeApp = appState;

    function animate() {
      if (activeApp !== appState) return;
      appState.rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      screenFrameAccum += delta;
      if (screenFrameAccum >= 0.033) {
        screenFrameAccum = 0;
        const bounce = screenManager.update(elapsed);
        auditorium.screenBounceLight.color.lerp(bounce, 0.25);
      }

      cameraController.update(delta);
      renderer.render(scene, camera);
    }

    animate();

    loader.setProgress(100, "Hall 01 ready");
    console.info(
      `[Lumina Cinema] Hall 01 initialized successfully (${stats.total} seats, ${width}×${height}).`
    );
    loader.hide();
  } catch (err) {
    console.error(`[Lumina Cinema] Failed during "${stage}":`, err);
    resizeObserver?.disconnect();
    seatMap2d?.dispose();
    screenManager?.dispose();
    auditorium?.dispose();
    seats?.dispose();
    cameraController?.dispose();
    if (renderer) {
      renderer.dispose();
      if (renderer.domElement.parentNode === canvasContainer) {
        canvasContainer.removeChild(renderer.domElement);
      }
    }
    loader.showError(
      "Unable to Load Hall 01",
      `Initialization failed while: ${stage}.`,
      err && err.message ? err.message : String(err)
    );
  }
}

// --- UI Helpers ---

function showTooltip(seat, clientX, clientY, selectedSeatId) {
  const isSelected = selectedSeatId === seat.id;
  tooltipSeat.textContent = `Row ${seat.row} · Seat ${seat.number}`;

  tooltipStatus.className = "tooltip-status";
  if (isSelected) {
    tooltipStatus.textContent = "Selected";
    tooltipStatus.classList.add("selected");
  } else if (seat.status === "unavailable") {
    tooltipStatus.textContent = "Unavailable (Booked)";
    tooltipStatus.classList.add("unavailable");
  } else {
    tooltipStatus.textContent = "Available";
    tooltipStatus.classList.add("available");
  }

  tooltipDist.textContent = `${seat.distanceToScreen.toFixed(1)} m`;

  const offsetX = 16;
  const offsetY = 16;
  const rect = tooltip.getBoundingClientRect();
  let x = clientX + offsetX;
  let y = clientY - rect.height - 8;
  if (x + rect.width > window.innerWidth - 12) {
    x = clientX - rect.width - offsetX;
  }
  if (y < 12) {
    y = clientY + offsetY;
  }

  tooltip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  tooltip.classList.remove("hidden");
}

function hideTooltip() {
  tooltip.classList.add("hidden");
}

function updateSeatPanel(seat, currentMode) {
  if (!seat) {
    selectedSeatHeading.textContent = "None Selected";
    selectedStatusPill.textContent = "Select Seat";
    selectedStatusPill.className = "status-pill neutral";
    detailRow.textContent = "—";
    detailNumber.textContent = "—";
    detailSection.textContent = "—";
    detailDistance.textContent = "—";
    detailAngle.textContent = "—";
    detailSightline.textContent = "—";
    btnViewSeat.disabled = true;
    return;
  }

  selectedSeatHeading.textContent = `Row ${seat.row} · Seat ${seat.number}`;
  detailRow.textContent = `Row ${seat.row}`;
  detailNumber.textContent = String(seat.number);
  detailSection.textContent = seat.section;
  detailDistance.textContent = `${seat.distanceToScreen.toFixed(1)} m`;
  detailAngle.textContent =
    seat.horizAngleDeg === 0 ? "Centered" : `${seat.horizAngleDeg}° off-center`;
  detailSightline.textContent = seat.sightlineLabel;

  selectedStatusPill.textContent = "Selected";
  selectedStatusPill.className = "status-pill selected";

  btnViewSeat.disabled = false;
  btnBackAuditorium.disabled = currentMode !== "seat";
}

function updateModeUI(mode, seat) {
  if (mode === "seat" && seat) {
    modeIndicator.classList.add("seat-mode");
    modeLabel.textContent = `Seat View · Row ${seat.row} Seat ${seat.number}`;
    interactionHint.textContent =
      "Drag to look around | Scroll to zoom · 360° Seat View";
    btnBackAuditorium.disabled = false;
  } else {
    modeIndicator.classList.remove("seat-mode");
    modeLabel.textContent = "Auditorium Overview";
    interactionHint.textContent =
      "Drag to look around | Scroll to zoom";
    btnBackAuditorium.disabled = true;
  }
}
