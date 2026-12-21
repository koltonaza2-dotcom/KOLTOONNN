import * as J from "jamango";
import { launchRequest, playerHud } from "./shared/commands";

let balloons = 0;
let score = 0;
let launched = 0;

J.onControlPress("KeyE", (playerId) => {
  if (playerId !== J.getLocalPlayer()) return;

  J.net.send(launchRequest, {
    action: "launch",
  });
});

J.net.listen(playerHud, (data) => {
  balloons = data.balloons;
  score = data.score;
  launched = data.launched;
});

J.onGameUiCanvas((ctx, width, height) => {
  const panelWidth = 230;
  const panelHeight = 100;
  const x = 18;
  const y = height - panelHeight - 18;

  ctx.save();

  ctx.fillStyle = "rgba(10, 15, 35, 0.85)";
  ctx.fillRect(x, y, panelWidth, panelHeight);

  ctx.strokeStyle = "#00FFFF";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, panelWidth, panelHeight);

  ctx.textAlign = "left";
  ctx.font = "bold 17px Arial";
  ctx.fillStyle = "#00FFFF";
  ctx.fillText("BALLOON ARENA", x + 12, y + 23);

  ctx.font = "14px Arial";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(`Balloons: ${balloons}`, x + 12, y + 47);
  ctx.fillText(`Score: ${score}`, x + 12, y + 67);
  ctx.fillText(`Launched: ${launched}`, x + 12, y + 87);

  ctx.restore();
});
