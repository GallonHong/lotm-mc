import { system } from "@minecraft/server";

// Managers call wake() after their first successful insertion. Recovery on
// world load may predate that hook, so also check for already restored work.
export function activityTimer(period, hasWork, update) {
 let timer;
 function wake() {
  if (timer !== undefined || !hasWork()) return;
  timer = system.runInterval(() => {
   try { if (hasWork()) update(); }
   finally {
    if (!hasWork()) {
     system.clearRun(timer);
     timer = undefined;
    }
   }
  }, period);
 }
 wake();
 return wake;
}
