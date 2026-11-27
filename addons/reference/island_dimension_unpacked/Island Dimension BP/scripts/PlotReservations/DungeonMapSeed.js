import { asciiBytes } from "./AsciiBytes";
export const DUNGEON_MAP_SEED_KEY = "dungeonMapSeed_v1";
let state = "uninitialized";
let result;
let diagnosticCode;
export function decodeDungeonMapSeed(input) {
    if (!isRecord(input) ||
        !exact(input, ["schemaVersion", "encoding", "seed", "source", "seedDigest"]))
        return { ok: false, code: "malformed" };
    if (input.schemaVersion !== 1 || input.encoding !== "base64url-256")
        return { ok: false, code: "unsupported" };
    if (input.source !== "operator" && input.source !== "generated")
        return { ok: false, code: "malformed" };
    if (typeof input.seed !== "string" ||
        !isCanonicalSeed(input.seed) ||
        typeof input.seedDigest !== "string")
        return { ok: false, code: "malformed" };
    if (input.seedDigest !== digest(input.seed))
        return { ok: false, code: "digest" };
    return { ok: true, value: input };
}
export function bootstrapDungeonMapSeed(db, operatorSeed) {
    if (result)
        return result;
    if (state === "initializing")
        return { ready: false, code: "MAP_SEED_NOT_READY" };
    state = "initializing";
    try {
        const persistedRead = readConsistent(db, DUNGEON_MAP_SEED_KEY);
        if (persistedRead.error)
            return retry("MAP_SEED_RETRYABLE_READ");
        const persisted = persistedRead.value;
        const persistedExists = persistedRead.present;
        if (persistedExists) {
            const decoded = decodeDungeonMapSeed(persisted);
            if (!decoded.ok ||
                (operatorSeed !== undefined &&
                    canonical(operatorSeed) !== decoded.value.seed))
                return block("MAP_SEED_BLOCKED");
            return ready(decoded.value);
        }
        const seed = operatorSeed === undefined ? generateSeed() : canonical(operatorSeed);
        if (!isCanonicalSeed(seed))
            return block("MAP_SEED_OPERATOR_INVALID");
        const record = {
            schemaVersion: 1,
            encoding: "base64url-256",
            seed,
            source: operatorSeed === undefined ? "generated" : "operator",
            seedDigest: digest(seed),
        };
        db.saveData(DUNGEON_MAP_SEED_KEY, record);
        const readBackRaw = readConsistent(db, DUNGEON_MAP_SEED_KEY);
        if (readBackRaw.error)
            return retry("MAP_SEED_RETRYABLE_READBACK");
        const readBack = decodeDungeonMapSeed(readBackRaw.value);
        if (!readBackRaw.present || !readBack.ok || readBack.value.seed !== seed)
            return block("MAP_SEED_READBACK_FAILED");
        return ready(readBack.value);
    }
    catch {
        // Early Bedrock evaluation is retryable; corrupt persisted material is not.
        diagnosticCode = "MAP_SEED_RETRYABLE_BOOTSTRAP_ERROR";
        state = "uninitialized";
        return { ready: false, code: "MAP_SEED_RETRYABLE_BOOTSTRAP" };
    }
}
export function retryDungeonMapSeed(db, operatorSeed) {
    if (state !== "uninitialized")
        return result ?? { ready: false, code: "MAP_SEED_BLOCKED" };
    return bootstrapDungeonMapSeed(db, operatorSeed);
}
export function resetDungeonMapSeedForChecks() {
    state = "uninitialized";
    result = undefined;
    diagnosticCode = undefined;
}
export function dungeonMapSeedDiagnosticCode() {
    return diagnosticCode;
}
export function seedDigest(seed) {
    return digest(seed);
}
function ready(record) {
    state = "ready";
    result = {
        ready: true,
        digestPrefix: record.seedDigest.slice(0, 12),
    };
    return result;
}
function retry(code) {
    state = "uninitialized";
    return { ready: false, code };
}
function block(code) {
    state = "blocked";
    result = { ready: false, code };
    return result;
}
function readConsistent(db, id) {
    try {
        const before = db.hasData(id);
        const value = db.readData(id);
        const after = db.hasData(id);
        return before === after
            ? { present: before, value }
            : { present: true, value, error: true };
    }
    catch {
        return { present: true, value: undefined, error: true };
    }
}
function isRecord(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}
function exact(v, fields) {
    const k = Object.keys(v).sort();
    return k.length === fields.length && fields.every((x) => k.includes(x));
}
function isCanonicalSeed(v) {
    return /^[A-Za-z0-9_-]{43}$/.test(v) && canonical(v) === v;
}
function canonical(v) {
    if (!/^[A-Za-z0-9_\-+/=]+$/.test(v))
        return "";
    const bytes = decode(v);
    return bytes.length === 32 ? encode(bytes) : "";
}
function generateSeed() {
    const bytes = new Uint8Array(32);
    const cryptoObject = globalThis.crypto;
    if (cryptoObject?.getRandomValues)
        return encode(cryptoObject.getRandomValues(bytes));
    for (let i = 0; i < bytes.length; i++)
        bytes[i] = Math.floor(Math.random() * 256);
    return encode(bytes);
}
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function encode(bytes) {
    let out = "";
    for (let i = 0; i < bytes.length; i += 3) {
        const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
        out +=
            alphabet[(n >>> 18) & 63] +
                alphabet[(n >>> 12) & 63] +
                alphabet[(n >>> 6) & 63] +
                alphabet[n & 63];
    }
    return out.slice(0, 43);
}
function decode(value) {
    const out = [];
    for (let i = 0; i < value.length; i += 4) {
        const a = alphabet.indexOf(value[i]), b = alphabet.indexOf(value[i + 1]), c = alphabet.indexOf(value[i + 2]), d = alphabet.indexOf(value[i + 3]);
        const n = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
        out.push((n >>> 16) & 255, (n >>> 8) & 255, n & 255);
    }
    return new Uint8Array(out.slice(0, 32));
}
function digest(seed) {
    const k = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
        0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
        0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
        0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
        0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
        0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
        0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
        0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
        0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const bytes = asciiBytes(`finearts:dungeon-map-seed-v1|${seed}`);
    const bit = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56)
        bytes.push(0);
    for (let i = 7; i >= 0; i--)
        bytes.push((bit / 2 ** (i * 8)) & 255);
    let h = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
        0x1f83d9ab, 0x5be0cd19,
    ];
    for (let p = 0; p < bytes.length; p += 64) {
        const w = new Array(64).fill(0);
        for (let i = 0; i < 16; i++)
            for (let j = 0; j < 4; j++)
                w[i] = (w[i] << 8) | bytes[p + i * 4 + j];
        for (let i = 16; i < 64; i++) {
            const x = w[i - 15], y = w[i - 2];
            w[i] =
                (w[i - 16] +
                    (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) +
                    w[i - 7] +
                    (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) |
                    0;
        }
        let [a, b, c, d, e, f, g, hh] = h;
        for (let i = 0; i < 64; i++) {
            const S1 = ((e >>> 6) | (e << 26)) ^
                ((e >>> 11) | (e << 21)) ^
                ((e >>> 25) | (e << 7)), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + k[i] + w[i]) | 0, S0 = ((a >>> 2) | (a << 30)) ^
                ((a >>> 13) | (a << 19)) ^
                ((a >>> 22) | (a << 10)), maj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + maj) | 0;
            [hh, g, f, e, d, c, b, a] = [
                g,
                f,
                e,
                (d + t1) | 0,
                c,
                b,
                a,
                (t1 + t2) | 0,
            ];
        }
        h = h.map((v, i) => (v + [a, b, c, d, e, f, g, hh][i]) | 0);
    }
    return h.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}
