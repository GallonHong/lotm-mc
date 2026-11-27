import { runDungeonOperationExecutorUnitBChecks } from "./DungeonIntegrationChecks";
runDungeonOperationExecutorUnitBChecks().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
