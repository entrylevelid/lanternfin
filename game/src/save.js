// Keeping the run between visits in localStorage (when the browser allows it).

import { SAVE_KEY } from './config.js';
import { reviveSession } from './session.js';

export function loadSession() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? reviveSession(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(session));
  } catch {
    // Storage may be off (a private window): the run then lasts this visit only.
  }
}

export function clearSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}
