/** In-memory, synchronous adapter for pure checks; never imported by production startup. */
export class TestDatabaseAdapter {
    constructor() {
        this.values = new Map();
        this.writeCount = 0;
    }
    failOnWrite(number) {
        this.failAtWrite = number;
        this.writeCount = 0;
    }
    readData(id) {
        this.readHook?.(id, this);
        return this.values.has(id) ? clone(this.values.get(id)) : null;
    }
    injectReadHook(hook) {
        this.readHook = hook;
    }
    injectPresenceHook(hook) {
        this.presenceHook = hook;
    }
    getData(id, callback) {
        callback(this.readData(id));
    }
    saveData(id, data) {
        this.boundary();
        this.values.set(id, clone(data));
    }
    deleteData(id) {
        this.boundary();
        this.values.delete(id);
    }
    hasData(id) {
        this.presenceHook?.(id, this);
        return this.values.has(id);
    }
    getIds(prefix = "") {
        return [...this.values.keys()].filter((id) => id.startsWith(prefix));
    }
    boundary() {
        this.writeCount++;
        if (this.failAtWrite === this.writeCount)
            throw new Error(`injected write failure at boundary ${this.writeCount}`);
    }
}
function clone(value) {
    return value === undefined ? undefined : structuredClone(value);
}
