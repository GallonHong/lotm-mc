import { APPROVED_SELECTION_CONFIG, TEST_ONLY_SELECTION_CONFIG, validateProductionSelectionConfig, } from "./DeterministicDungeonMap";
import { DUNGEON_MAP_SEED_KEY, decodeDungeonMapSeed } from "./DungeonMapSeed";
import { DUNGEON_GENERATION_ENABLED, DUNGEON_TEST_MODE, MATERIALIZATION_ENABLED, } from "./FeatureGates";
import { PlotReservationRepository } from "./PlotReservationRepository";
/** Orders seed/config/repository construction and finite-ID maintenance without a coordinate scan. */
export class DungeonStartupService {
    constructor(status, repository) {
        this.status = status;
        this.cursor = 0;
        this.repository = repository;
    }
    static create(db) {
        let raw;
        try {
            raw = db.readData(DUNGEON_MAP_SEED_KEY);
        }
        catch {
            raw = undefined;
        }
        const seed = decodeDungeonMapSeed(raw);
        if (!seed.ok) {
            // A fail-closed repository still protects persisted player/dungeon records.
            const repository = new PlotReservationRepository(db, {
                seed: "",
                seedDigest: "",
                materializationEnabled: false,
            });
            return new DungeonStartupService({
                state: "blocked",
                code: "SEED_NOT_READY",
                cursor: 0,
                materialization: false,
                generation: false,
            }, repository);
        }
        const testMode = DUNGEON_TEST_MODE;
        const config = testMode
            ? TEST_ONLY_SELECTION_CONFIG
            : APPROVED_SELECTION_CONFIG;
        const configValid = testMode
            ? true
            : validateProductionSelectionConfig(config).ok;
        if (!configValid)
            return new DungeonStartupService({
                state: "blocked",
                code: "CONFIG_INVALID",
                cursor: 0,
                materialization: false,
                generation: false,
            });
        const repository = new PlotReservationRepository(db, {
            seed: seed.value.seed,
            seedDigest: seed.value.seedDigest,
            config,
            materializationEnabled: MATERIALIZATION_ENABLED,
            testMode,
        });
        return new DungeonStartupService({
            state: "ready",
            code: "READY",
            cursor: 0,
            materialization: MATERIALIZATION_ENABLED,
            generation: DUNGEON_GENERATION_ENABLED,
        }, repository);
    }
    /** One bounded pass over persisted IDs; callers schedule this at their own tick cadence. */
    reconcileStep(budget) {
        if (!this.repository || this.status.state !== "ready")
            return this.status;
        const report = this.repository.reconcile(Math.max(0, budget), this.cursor);
        this.cursor = report.cursor;
        return { ...this.status, cursor: this.cursor };
    }
}
