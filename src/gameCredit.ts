import { expo } from "../app.json";

const year = new Date().getFullYear();
const copyright = `© 2026${year > 2026 ? `–${year}` : ""} immusic`;
export const GAME_CREDIT = `Версия ${expo.version} · ${copyright}`;
