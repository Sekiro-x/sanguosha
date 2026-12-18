let active = null;
let tickHandle;

function tick() {
  const {element, value, endAt, durationMs, warningMs} = active;
  const remaining = Math.max(0, endAt - performance.now());
  const seconds = Math.ceil(remaining / 1000);
  if (value.textContent !== String(seconds)) {
    value.textContent = String(seconds);
    element.setAttribute('aria-label', '剩余 ' + seconds + ' 秒');
  }
  element.classList.toggle('urgent', remaining <= warningMs);
  element.style.setProperty('--clock-left', String(remaining / durationMs));
  if (remaining > 0) {
    tickHandle = setTimeout(tick, Math.min(250, remaining));
  } else if (!active.expiryChecked) {
    active.expiryChecked = true;
    active.onExpire?.();
  }
}

export function syncTurnClock(slot, game, onExpire) {
  clearTimeout(tickHandle);
  const timer = game?.timer;
  if (!slot || !timer || !Number.isFinite(game.serverNow) || !Number.isFinite(timer.deadline) || !(timer.durationMs > 0)) {
    slot?.replaceChildren();
    active = null;
    return;
  }

  // Host and client wall clocks can differ. Anchor the host's remaining time to a local monotonic clock.
  const key = [game.voiceGameId, timer.id ?? (timer.seat + '/' + timer.deadline)].join('/');
  const remaining = Math.max(0, Math.min(timer.durationMs, timer.deadline - game.serverNow));
  const estimate = performance.now() + remaining;
  const sameDecision = active?.key === key;
  const endAt = sameDecision ? Math.min(active.endAt, estimate) : estimate;
  const expiryChecked = sameDecision && active.expiryChecked;
  if (!active || active.element.parentNode !== slot) {
    const element = document.createElement('span');
    element.className = 'turn-clock';
    element.setAttribute('role', 'timer');
    element.setAttribute('aria-live', 'off');
    const value = document.createElement('strong');
    const unit = document.createElement('small');
    unit.textContent = '秒';
    element.append(value, unit);
    slot.replaceChildren(element);
    active = {element, value};
  }
  const warningMs = game.draft ? 10_000 : 3_000;
  Object.assign(active, {key, endAt, durationMs:timer.durationMs, warningMs, expiryChecked, onExpire});
  tick();
}
