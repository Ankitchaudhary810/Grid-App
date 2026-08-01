import { stringToColor } from "./color";

export type DummyUser = { id: string; username: string; color: string };
const STORAGE_KEY = "grid-app-user";

export function getStoredUser(): DummyUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function saveUser(user: DummyUser) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function createDummyUser(username: string): DummyUser {
  return { id: crypto.randomUUID(), username, color: stringToColor(username) };
}
