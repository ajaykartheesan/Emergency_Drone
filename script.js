const canvas = document.getElementById("gameCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

if (canvas && ctx) {
  console.log("Emergency Drone initialized. Canvas and 2D context are ready.");
} else {
  console.error("Failed to initialize canvas or 2D rendering context.");
}
