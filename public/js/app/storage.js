const sessionKey = 'sanguosha.room.v1';
const nicknameKey = 'sanguosha.name';

export function readSession() {
  try {
    const value = JSON.parse(sessionStorage.getItem(sessionKey));
    return /^\d{6}$/.test(value?.code) && value.token ? value : null;
  } catch { return null; }
}

export function saveSession(session) {
  try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {}
}

export function clearSession() {
  try { sessionStorage.removeItem(sessionKey); } catch {}
}

export function readNickname() {
  try { return localStorage.getItem(nicknameKey) || ''; } catch { return ''; }
}

export function saveNickname(nickname) {
  try { localStorage.setItem(nicknameKey, nickname); } catch {}
}
