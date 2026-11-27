import { runDungeonIntegrationChecks } from "../TerrainGenerate/DungeonIntegrationChecks";
import { runPermissionPolicyChecks } from "../eventsListeners/PermissionPolicyChecks";
import { runPureChecks } from "./PureChecks";
runPermissionPolicyChecks();
runPureChecks()
    .then(() => runDungeonIntegrationChecks())
    .then(() => console.log("Pure checks passed"));
