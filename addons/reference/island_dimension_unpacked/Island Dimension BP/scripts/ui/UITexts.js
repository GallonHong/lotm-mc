import { MSG_Creator } from "../utils/MSGcreator";
export function uiMsg(key) {
    return new MSG_Creator().addText(key, true).compositeRaw();
}
export function uiTr(key) {
    return { translate: key };
}
export function uiText(text) {
    return { text };
}
export function uiRaw(...parts) {
    return { rawtext: parts };
}
export function uiColor(color, key) {
    return uiRaw(uiText(color), uiTr(key));
}
