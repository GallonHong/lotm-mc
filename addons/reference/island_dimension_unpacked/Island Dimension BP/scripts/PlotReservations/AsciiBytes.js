/** Encode required-ASCII domain strings without browser or Bedrock globals. */
export function asciiBytes(value) {
    const bytes = [];
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i);
        if (code > 0x7f)
            throw new Error("ASCII input required");
        bytes.push(code);
    }
    return bytes;
}
