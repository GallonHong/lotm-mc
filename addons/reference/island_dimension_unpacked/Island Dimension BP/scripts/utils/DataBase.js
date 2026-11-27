import { world } from "@minecraft/server";
// Dynamic properties have a 32,767-byte string limit; 30,000 is a safe chunk size.
const CHUNK_SIZE = 30_000;
const PROP_PREFIX = "finearts_island_dimension:";
// Scoreboard that tracks how many chunks each entry occupies.
// Fake-player name = entry id, score = chunk count.
const SCOREBOARD_ID = "fa_db_meta";
export class Database {
    constructor() { }
    static getInstance() {
        if (!Database.instance) {
            Database.instance = new Database();
        }
        return Database.instance;
    }
    saveData(id, data) {
        const json = JSON.stringify(data);
        const chunks = this.splitChunks(json);
        const oldCount = this.getChunkCount(id);
        for (let i = 0; i < chunks.length; i++) {
            world.setDynamicProperty(`${PROP_PREFIX}${id}:${i}`, chunks[i]);
        }
        // Remove leftover chunks when new data is smaller than previous
        for (let i = chunks.length; i < oldCount; i++) {
            world.setDynamicProperty(`${PROP_PREFIX}${id}:${i}`, undefined);
        }
        this.setChunkCount(id, chunks.length);
    }
    /** Callback-based read — kept for backward compatibility; executes synchronously. */
    getData(id, callback) {
        callback(this.readData(id));
    }
    deleteData(id) {
        const count = this.getChunkCount(id);
        for (let i = 0; i < count; i++) {
            world.setDynamicProperty(`${PROP_PREFIX}${id}:${i}`, undefined);
        }
        this.clearChunkCount(id);
    }
    deleteAllData() {
        for (const prop of world.getDynamicPropertyIds()) {
            if (prop.startsWith(PROP_PREFIX)) {
                world.setDynamicProperty(prop, undefined);
            }
        }
        try {
            world.scoreboard.removeObjective(SCOREBOARD_ID);
        }
        catch {
            return;
        }
    }
    hasData(id) {
        return this.getChunkCount(id) > 0;
    }
    getIds(prefix = "") {
        try {
            const obj = world.scoreboard.getObjective(SCOREBOARD_ID);
            if (!obj)
                return [];
            return obj
                .getParticipants()
                .map((p) => p.displayName)
                .filter((id) => id.startsWith(prefix) && this.getChunkCount(id) > 0);
        }
        catch {
            return [];
        }
    }
    // ─── Helpers privados ────────────────────────────────────────────────────
    readData(id) {
        const count = this.getChunkCount(id);
        if (count === 0)
            return null;
        let json = "";
        for (let i = 0; i < count; i++) {
            const chunk = world.getDynamicProperty(`${PROP_PREFIX}${id}:${i}`);
            if (chunk === undefined)
                return null; // data is corrupted/incomplete
            json += chunk;
        }
        try {
            return JSON.parse(json);
        }
        catch {
            return null;
        }
    }
    splitChunks(str) {
        const chunks = [];
        for (let i = 0; i < str.length; i += CHUNK_SIZE) {
            chunks.push(str.slice(i, i + CHUNK_SIZE));
        }
        if (chunks.length === 0)
            chunks.push("");
        return chunks;
    }
    getChunkCount(id) {
        try {
            return world.scoreboard.getObjective(SCOREBOARD_ID)?.getScore(id) ?? 0;
        }
        catch {
            return 0;
        }
    }
    setChunkCount(id, count) {
        const obj = world.scoreboard.getObjective(SCOREBOARD_ID) ??
            world.scoreboard.addObjective(SCOREBOARD_ID, SCOREBOARD_ID);
        obj.setScore(id, count);
    }
    clearChunkCount(id) {
        try {
            const obj = world.scoreboard.getObjective(SCOREBOARD_ID);
            if (!obj)
                return;
            const participant = obj
                .getParticipants()
                .find((p) => p.displayName === id);
            if (participant)
                obj.removeParticipant(participant);
        }
        catch {
            return;
        }
    }
}
