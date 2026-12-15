import { world } from "@minecraft/server";

const LEDGER = "apoc_city_coins";
const START_BALANCE = "apoc_extract:start_balance:v1";

function score(objective, participant) {
 return Math.max(0, objective?.getScore(participant) ?? 0);
}

export function startCityCoinRun(player) {
 try {
  const id = player.scoreboardIdentity ?? player;
  world.scoreboard.getObjective(LEDGER)?.setScore(id, 0);
  player.setDynamicProperty(START_BALANCE, score(world.scoreboard.getObjective("money"), id));
 } catch (error) { console.warn(`[ExtractionCity] failed to start coin ledger: ${error}`); }
}

export function clearCityCoinRun(player) {
 try {
  world.scoreboard.getObjective(LEDGER)?.setScore(player.scoreboardIdentity ?? player, 0);
  player.setDynamicProperty(START_BALANCE, undefined);
 } catch (error) { console.warn(`[ExtractionCity] failed to clear coin ledger: ${error}`); }
}

export function settleCityDeathCoins(player) {
 try {
  const id = player.scoreboardIdentity ?? player;
  const ledger = world.scoreboard.getObjective(LEDGER);
  const earned = score(ledger, id);
  if (!earned) return 0;
  const accounts = world.scoreboard.getObjective("money");
  if (!accounts) return 0;
  const balance = score(accounts, id);
  const baseline = player.getDynamicProperty(START_BALANCE) ?? Math.max(0, balance - earned);
  const lost = Math.min(Math.floor(earned / 2), Math.max(0, balance - baseline));
  ledger.setScore(id, 0);
  try {
   if (lost) accounts.setScore(id, balance - lost);
  } catch (error) {
   ledger.setScore(id, earned);
   throw error;
  }
  if (lost) {
   try { player.sendMessage(`§c[摸金都市] 行动失败，损失本局获得的金币 ${lost} 枚。`); } catch {}
  }
  return lost;
 } catch (error) {
  console.warn(`[ExtractionCity] failed to settle death coins: ${error}`);
  return 0;
 }
}
