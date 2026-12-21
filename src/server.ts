import * as J from "jamango";
import { launchRequest, playerHud } from "./shared/commands";

type PlayerSave = {
  balloons: number;
  score: number;
  launched: number;
};

const STARTING_SAVE: PlayerSave = {
  balloons: 0,
  score: 0,
  launched: 0,
};

const pickupAreas: number[] = [];
const pickupCooldowns = new Map<string, number>();

function getSave(playerId: number): PlayerSave {
  const data = J.getPlayerPersistentData(playerId) as
    | Partial<PlayerSave>
    | undefined;

  return {
    balloons: Math.max(0, Number(data?.balloons) || 0),
    score: Math.max(0, Number(data?.score) || 0),
    launched: Math.max(0, Number(data?.launched) || 0),
  };
}

function savePlayer(playerId: number, data: PlayerSave): void {
  J.setPlayerPersistentData(playerId, data);
}

function updateHud(playerId: number): void {
  const data = getSave(playerId);

  J.net.send(playerHud, {
    balloons: data.balloons,
    score: data.score,
    launched: data.launched,
  }, playerId);
}

function buildBalloon(x: number, z: number, color: string): void {
  const cube = J.BLOCK_SHAPE_CUBE;
  const white = J.assets.blocks.White.id;

  // A simple block-built balloon shape.
  J.setBlock([x, 2, z], cube, color);
  J.setBlock([x, 3, z], cube, color);
  J.setBlock([x - 1, 3, z], cube, color);
  J.setBlock([x + 1, 3, z], cube, color);
  J.setBlock([x, 4, z], cube, color);
  J.setBlock([x, 1, z], cube, white);
}

function buildArena(): void {
  const positions: [number, number, number][] = [];
  const shapes: number[] = [];
  const types: string[] = [];

  const grass = J.assets.blocks.Grass.id;
  const cyan = J.assets.blocks.Cyan.id;
  const purple = J.assets.blocks.Purple.id;
  const yellow = J.assets.blocks.Yellow.id;
  const red = J.assets.blocks.Red.id;

  // Main arena floor.
  for (let x = -16; x <= 16; x++) {
    for (let z = -16; z <= 16; z++) {
      positions.push([x, 0, z]);
      shapes.push(J.BLOCK_SHAPE_CUBE);
      types.push(grass);
    }
  }

  J.setBlocks(positions, shapes, types);

  // Colorful arena pads.
  for (let x = -12; x <= 12; x += 4) {
    for (let z = -12; z <= 12; z += 4) {
      J.setBlock([x, 1, z], J.BLOCK_SHAPE_CUBE, cyan);
    }
  }

  // Four target towers.
  const targetPositions: [number, number][] = [
    [-13, -13],
    [13, -13],
    [-13, 13],
    [13, 13],
  ];

  for (const [x, z] of targetPositions) {
    J.setBlock([x, 1, z], J.BLOCK_SHAPE_CUBE, purple);
    J.setBlock([x, 2, z], J.BLOCK_SHAPE_CUBE, yellow);
    J.setBlock([x, 3, z], J.BLOCK_SHAPE_CUBE, red);
  }

  // Six collectible balloon stations.
  const stations: [number, number, string][] = [
    [-8, -5, red],
    [0, -8, yellow],
    [8, -5, cyan],
    [-8, 6, purple],
    [0, 9, red],
    [8, 6, yellow],
  ];

  for (const [x, z, color] of stations) {
    buildBalloon(x, z, color);

    const area = J.spawnSphereArea(1.8);
    J.setEntityPosition(area, [x, 2.5, z], true);
    pickupAreas.push(area);
  }

  J.sendChatMessage(
    "BALLOON ARENA is ready! Collect balloons and press E to launch them.",
    "#00FFFF",
  );
}

J.onGameStart(() => {
  if (!J.net.isServer) return;
  buildArena();
});

J.onPlayerJoin((playerId, persistentData) => {
  if (!J.net.isServer) return;

  let data: PlayerSave;

  if (persistentData === undefined) {
    data = { ...STARTING_SAVE };
    savePlayer(playerId, data);
  } else {
    data = getSave(playerId);
    savePlayer(playerId, data);
  }

  updateHud(playerId);

  J.sendChatMessage(
    "Welcome to BALLOON ARENA! Find a balloon station, then press E to launch.",
    "#00FFFF",
    [playerId],
  );
});

J.onPlayerLeave((playerId) => {
  pickupCooldowns.forEach((_time, key) => {
    if (key.startsWith(`${playerId}:`)) {
      pickupCooldowns.delete(key);
    }
  });
});

// Collect balloons when a player enters a station.
J.onEntityCollisionStart({}, (sourceId, targetId) => {
  if (!J.net.isServer) return;

  const players = J.getAllPlayers();

  const playerId = players.includes(sourceId)
    ? sourceId
    : players.includes(targetId)
      ? targetId
      : undefined;

  if (playerId === undefined) return;

  const areaId = pickupAreas.includes(sourceId)
    ? sourceId
    : pickupAreas.includes(targetId)
      ? targetId
      : undefined;

  if (areaId === undefined) return;

  const now = J.getWorldTime();
  const cooldownKey = `${playerId}:${areaId}`;
  const lastPickup = pickupCooldowns.get(cooldownKey) ?? -100;

  if (now - lastPickup < 1.5) return;

  pickupCooldowns.set(cooldownKey, now);

  const data = getSave(playerId);
  data.balloons += 1;
  savePlayer(playerId, data);
  updateHud(playerId);

  J.sendChatMessage(
    `Balloon collected! You now have ${data.balloons}.`,
    "#FFFF00",
    [playerId],
  );
});

// Handle launch requests from clients.
J.net.listen(launchRequest, (_request, playerId) => {
  if (!J.net.isServer || playerId === undefined) return;

  const data = getSave(playerId);

  if (data.balloons <= 0) {
    J.sendChatMessage(
      "You need to collect a balloon first!",
      "#FF7777",
      [playerId],
    );
    return;
  }

  data.balloons -= 1;
  data.score += 10;
  data.launched += 1;

  savePlayer(playerId, data);
  updateHud(playerId);

  J.sendChatMessage(
    `BALLOON LAUNCHED! +10 points! Total score: ${data.score}`,
    "#00FF00",
    [playerId],
  );
});
