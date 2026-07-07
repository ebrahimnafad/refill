import confetti from "canvas-confetti";
import { C } from "../theme/tokens";

export function triggerConfetti() {
  const opts = { spread: 70, origin: { y: 0.7 }, colors: [C.go, C.hold, C.highlight, "#4ECDC4", "#FFE66D"] };
  confetti({ ...opts, particleCount: 60, angle: 60 });
  confetti({ ...opts, particleCount: 60, angle: 120 });
}
