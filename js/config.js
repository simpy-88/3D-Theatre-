/**
 * Central configuration for the INOX LUXE IMAX — Phoenix Marketcity, Velachery 3D Simulator.
 * All dimensions are in meters (1 Three.js unit = 1 meter).
 * Coordinate convention: screen sits at -Z facing +Z; audience sits on +Z facing -Z.
 *
 * Screen dimensions match the published reference specs (~63.0 ft × 33.1 ft, 1.90:1 IMAX).
 * Seating layout is an adjustable ~440-seat reference model inspired by the auditorium photos
 * (not represented as the theatre's exact original seat map).
 */

export const ROOM = {
  width: 23.0,              // X from -11.5 to +11.5
  halfWidth: 11.5,
  frontWallZ: -2.5,
  backWallZ: 24.4,
  ceilingFrontY: 12.2,      // Tall hall to frame the 33.1 ft (10.09 m) IMAX screen
  ceilingBackY: 11.8,
  frontApronZ: 2.2,         // Open carpeted dark front apron in front of Row A
  stageHeight: 0.28,
};

export const SCREEN = {
  width: 19.2,              // 63.0 ft
  height: 10.09,            // 33.1 ft (1.90:1 digital IMAX ratio)
  centerX: 0,
  centerY: 6.18,            // Bottom edge ~1.135 m, top edge ~11.225 m (nearly floor-to-ceiling)
  centerZ: -1.55,           // Center of the gentle concave IMAX screen arc
  curveDepth: 0.72,         // Subtle concave curve toward outer wings
  frameThickness: 0.22,     // Minimal masking border (wall-to-wall IMAX aesthetic)
  frameDepth: 0.2,
};

/**
 * Adjustable reference seating plan totaling 440 seats:
 *   Rows A–B: 4 + 16 + 4 = 24 seats/row (48 seats)
 *   Rows C–P: 5 + 18 + 5 = 28 seats/row (392 seats)
 *   Total: 440 seats across 16 stadium-tiered curved rows.
 */
export const SEATING = {
  rows: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"],
  rowPlans: {
    A: { left: 4, center: 16, right: 4 },
    B: { left: 4, center: 16, right: 4 },
    // Default for rows C–P
    default: { left: 5, center: 18, right: 5 },
  },
  firstRowZ: 5.5,           // Row A center Z (at x = 0)
  rowPitch: 1.04,           // Compact front-to-back IMAX pitch
  rowRise: 0.42,            // Steep stadium rise for unobstructed sightlines to tall screen
  seatPitch: 0.58,          // Realistic high-back cinema chair center-to-center spacing
  aisleWidth: 1.5,          // Wide stepped left/right aisles with subtle blue LED edging
  rowCurveDepth: 1.15,      // Gentle concave seating arc matching the curved IMAX screen
  eyeHeight: 1.15,          // Seated eye level above local row floor
  eyeOffsetZ: 0.05,         // Slightly forward of backrest center (toward screen is -Z)
  backWalkwayEndZ: 24.4,
};

/**
 * Helper to fetch the wing/center seat counts for any row letter.
 */
export function getRowPlan(rowLetter) {
  return SEATING.rowPlans[rowLetter] || SEATING.rowPlans.default;
}

/**
 * Color states synchronized between the 2D seat map legend and 3D InstancedMesh colors.
 * Predominantly dark charcoal upholstery matching reference photos, with clear blue selected
 * and muted red unavailable/booked states.
 */
export const SEAT_COLORS = {
  available: 0x3b4250,
  availableHover: 0x5c6f8e,
  selected: 0x2f7cf6,
  unavailable: 0x6b2530,
  unavailableHover: 0x7d303c,
};

/**
 * Realistic sample distribution of unavailable / booked seats across the 440-seat reference layout.
 * Leaves H14 (sweet spot center) available as the default selection.
 */
export const UNAVAILABLE_SEATS = new Set([
  "A10", "A11", "A12",
  "B12", "B13", "B14",
  "C9", "C10", "C20", "C21",
  "D11", "D12", "D13", "D14", "D15",
  "E6", "E7", "E16", "E17", "E18",
  "F8", "F9", "F13", "F14", "F15", "F24", "F25",
  "G10", "G11", "G12", "G17", "G18", "G19",
  "H4", "H5", "H10", "H11", "H12", "H17", "H18", "H19",
  "I9", "I10", "I14", "I15", "I16", "I22", "I23",
  "J11", "J12", "J13", "J20", "J21", "J22",
  "K7", "K8", "K14", "K15", "K16",
  "L12", "L13", "L14", "L15",
  "M1", "M2", "M17", "M18", "M19",
  "N9", "N10", "N11",
  "O14", "O15",
  "P20", "P21", "P22",
]);

export const DEFAULT_SELECTED_SEAT = "H14";

export const CAMERA_CONFIG = {
  overview: {
    position: [8.4, 8.6, 21.8],
    target: [0.0, 4.9, 10.2],     // Centered in open air inside the IMAX hall for 360° orbit
    fov: 58,
  },
  seatFov: 60,
  seatMinFov: 32,
  seatMaxFov: 80,
  transitionDurationMs: 920,
  maxAbsolutePitch: (82 * Math.PI) / 180,
  bounds: {
    minX: -ROOM.halfWidth + 0.85,
    maxX: ROOM.halfWidth - 0.85,
    minY: 0.9,
    maxY: ROOM.ceilingBackY - 0.75,
    minZ: ROOM.frontApronZ + 0.25,
    maxZ: ROOM.backWallZ - 0.85,
  },
};

/**
 * Computes the Z position along the concave curved IMAX screen for a given world X.
 */
export function getScreenSurfaceZ(x) {
  const halfW = SCREEN.width / 2;
  const norm = Math.max(-1, Math.min(1, x / halfW));
  return SCREEN.centerZ + SCREEN.curveDepth * norm * norm;
}

/**
 * Computes the Z offset (negative = curved slightly closer to screen at outer wings)
 * for a given row seat X position.
 */
export function getRowCurveOffsetZ(x) {
  const refHalfWidth = 9.6;
  const norm = Math.max(-1.1, Math.min(1.1, x / refHalfWidth));
  return -SEATING.rowCurveDepth * norm * norm;
}
