import type { ClientGame } from "@/engine/runtime";
import { flipRenderer } from "./render";
import { flipSim, type FlipState } from "./sim";

const flip: ClientGame<FlipState> = {
  sim: flipSim,
  renderer: flipRenderer,
  sounds: { flip: "blip", point: "point", hit: "hit" },
};

export default flip;
