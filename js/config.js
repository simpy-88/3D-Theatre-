/**
 * Central configuration for the 3D Cinema Auditorium Simulator.
 * All dimensions are in meters (1 Three.js unit = 1 meter).
 * Coordinate convention: screen sits at -Z facing +Z; audience sits on +Z facing -Z.
 */

export const ROOM = {
  width: 15.6,            // X from -7.8 to +7.8
  halfWidth: 7.8,
  frontWallZ: -2.0,
  backWallZ: 18.6,
  ceilingFrontY: 9.4,
  ceilingBackY: 9.0,
  stageDepth: 2.9,        // Stage from frontWallZ (-2.0) to +0.9
  stageEndZ: 0.9,
  stageHeight: 0.42,
};

export const SCREEN = {
  width: 12.8,            // 2.37:1 CinemaScope wide format
  height: 5.4,
  centerX: 0,
  centerY: 3.65,
  centerZ: -1.35,         // Center of the concave arc
  curveDepth: 0.42,       // Subtle Dolby/IMAX concave curve toward outer edges
  frameThickness: 0.38,
  frameDepth: 0.22,
};

export const SEATING = {
  rows: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"],
  firstRowZ: 4.5,         // Row A center Z
  rowPitch: 1.18,         // Front-to-back spacing between rows
  rowRise: 0.36,          // Stadium elevation step per row
  seatPitch: 0.62,        // Center-to-center horizontal seat width
  aisleWidth: 1.2,        // Width of left and right walkways
  leftWingCount: 3,       // Seats 1–3
  centerBlockCount: 10,   // Seats 4–13
  rightWingCount: 3,      // Seats 14–16
  eyeHeight: 1.15,        // Seated eye level above row floor
  eyeOffsetZ: 0.04,       // Slightly forward of backrest center (toward screen is -Z)
  backWalkwayEndZ: 18.6,
};

export const SEAT_COLORS = {
  // Neutral slate-charcoal for available seats (matches 2D seat map legend)
  available: {
    color: 0x454e61,
    emissive: 0x0b0e14,
    emissiveIntensity: 0.22,
    roughness: 0.84,
    metalness: 0.08,
  },
  availableHover: {
    color: 0x627391,
    emissive: 0x162947,
    emissiveIntensity: 0.5,
    roughness: 0.68,
    metalness: 0.1,
  },
  // Luminous blue for selected seat (synchronized with 2D seat map)
  selected: {
    color: 0x2f7cf6,
    emissive: 0x0d3f9c,
    emissiveIntensity: 0.72,
    roughness: 0.42,
    metalness: 0.16,
  },
  // Muted deep red for unavailable / booked seats (matches 2D seat map legend)
  unavailable: {
    color: 0x6b232e,
    emissive: 0x1a0609,
    emissiveIntensity: 0.24,
    roughness: 0.88,
    metalness: 0.05,
  },
  unavailableHover: {
    color: 0x7c2c38,
    emissive: 0x240a0e,
    emissiveIntensity: 0.34,
    roughness: 0.82,
    metalness: 0.06,
  },
  unavailableSelected: {
    color: 0x6b232e,
    emissive: 0x1a0609,
    emissiveIntensity: 0.24,
    roughness: 0.88,
    metalness: 0.05,
  },
};

/**
 * Curated realistic cluster of unavailable (occupied/reserved) seats.
 * Uses `${row}${number}` IDs.
 */
export const UNAVAILABLE_SEATS = new Set([
  "A6", "A7",
  "B10", "B11",
  "C5", "C6", "C14", "C15",
  "D7", "D8", "D9", "D10",
  "E4", "E5", "E11", "E12", "E13",
  "F7", "F8", "F9", "F15",
  "G2", "G3", "G8", "G9", "G10",
  "H6", "H7", "H12", "H13",
  "I9", "I10",
  "J4", "J5",
]);

export const CAMERA_CONFIG = {
  overview: {
    position: [5.1, 6.0, 15.6],
    target: [0.0, 3.25, 8.6],     // Centered in open air above seats for unobstructed 360° orbiting
    fov: 58,
  },
  seatFov: 58,
  seatMinFov: 32,
  seatMaxFov: 78,
  transitionDurationMs: 920,
  // Vertical look-around limit in seat mode (total pitch from horizon, prevents upside-down flip)
  maxAbsolutePitch: THREE_DEG_TO_RAD(82),
  // Keep overview camera strictly inside the auditorium walls
  bounds: {
    minX: -ROOM.halfWidth + 0.65,
    maxX: ROOM.halfWidth - 0.65,
    minY: 0.75,
    maxY: ROOM.ceilingBackY - 0.65,
    minZ: ROOM.stageEndZ + 0.3,
    maxZ: ROOM.backWallZ - 0.75,
  },
};

function THREE_DEG_TO_RAD(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Computes the Z position along the curved screen surface for a given world X.
 */
export function getScreenSurfaceZ(x) {
  const halfW = SCREEN.width / 2;
  const norm = Math.max(-1, Math.min(1, x / halfW));
  return SCREEN.centerZ + SCREEN.curveDepth * norm * norm;
}

