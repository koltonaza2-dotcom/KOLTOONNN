import * as J from "jamango";

export const launchRequest = J.net.defineCommand<{
  action: "launch";
}>("balloon_arena_launch");

export const playerHud = J.net.defineCommand<{
  balloons: number;
  score: number;
  launched: number;
}>("balloon_arena_hud");
