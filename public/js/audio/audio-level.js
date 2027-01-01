// Keep the original on/off preference and remember the last audible level.
export function createVolume(id, initial, apply) {
  const key = 'sanguosha.' + id;
  let level = initial;
  let muted = false;
  try {
    muted = localStorage.getItem(key + '.enabled') === 'off';
    const saved = Number(localStorage.getItem(key + '.volume'));
    if (Number.isInteger(saved) && saved > 0 && saved <= 100) level = saved;
  } catch {}

  function setLevel(value) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(100, Math.round(value)));
    muted = next === 0;
    if (!muted) level = next;
    try {
      localStorage.setItem(key + '.enabled', muted ? 'off' : 'on');
      localStorage.setItem(key + '.volume', String(level));
    } catch {}
    apply();
  }

  return {
    get level() { return muted ? 0 : level; },
    get gain() { return this.level / 100; },
    setLevel,
    toggle() { setLevel(muted ? level : 0); },
  };
}
