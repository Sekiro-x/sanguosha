const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const travel = 510, lifetime = 950;
let table, gameId, cursor, listeners;
let layer, frame, arrows = [];

function svg(tag, parent, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
  parent.append(node);
  return node;
}

function clear() {
  cancelAnimationFrame(frame);
  frame = null;
  layer?.remove();
  layer = null;
  arrows = [];
}

function suspend() {
  clear();
  cursor = null;
}

function connect(container, id) {
  suspend();
  listeners?.abort();
  table = id ? container : null;
  gameId = id;
  if (!table) return;
  listeners = new AbortController();
  const options = {signal:listeners.signal};
  document.addEventListener('visibilitychange', suspend, options);
  window.addEventListener('pagehide', suspend, options);
  window.addEventListener('resize', clear, options);
  window.addEventListener('scroll', placeArrows, options);
  window.visualViewport?.addEventListener('scroll', placeArrows, options);
  reducedMotion.addEventListener('change', clear, options);
}

// Merge before creating SVG nodes: a redirect and its original declaration can
// arrive in a single poll, or replace one branch while its siblings are flying.
function mergeEvents(events) {
  const uses = new Map();
  for (const arrow of arrows) {
    if (!uses.has(arrow.id)) uses.set(arrow.id,new Map());
    uses.get(arrow.id).set(arrow.target,arrow);
  }
  const start = performance.now();
  for (const event of events) {
    const id = event.redirectOf ?? event.id;
    const targets = uses.get(id) || new Map();
    targets.delete(event.redirectFrom);
    for (const target of event.targets) {
      if (target !== event.source) targets.set(target,{id,source:event.source,target,start});
    }
    uses.delete(id);
    if (targets.size) uses.set(id,targets);
  }
  // Limit visual clutter after a burst of actions without splitting a volley.
  const next = [];
  for (const targets of [...uses.values()].slice(-3).reverse()) {
    if (next.length + targets.size > 12) break;
    next.unshift(...targets.values());
  }
  for (const arrow of arrows) if (!next.includes(arrow)) arrow.group.remove();
  arrows = next;
  for (const arrow of arrows) if (!arrow.group) addArrow(arrow);
}

function addArrow(arrow) {
  layer ??= svg('svg', document.body, {class:'card-use-effects', 'aria-hidden':'true', focusable:'false'});
  const group = svg('g', layer, {'data-source':arrow.source, 'data-target':arrow.target});
  const tail = svg('path', group, {class:'use-trail'});
  const origin = svg('circle', group, {class:'use-origin', r:0});
  const head = svg('g', group, {class:'use-head', transform:'scale(0)'});
  svg('path', head, {d:'M0 0 -30 -11 -23 0 -30 11 Z'});
  svg('path', head, {class:'use-tip', d:'M-3 0 -25 -8 -20 0 Z'});
  const impact = svg('circle', group, {class:'use-impact', r:0});
  Object.assign(arrow,{group,tail,origin,head,impact});
}

function center(node) {
  const rect = node.getBoundingClientRect();
  if (rect.width && rect.height) return {x:rect.left + rect.width/2, y:rect.top + rect.height/2};
}

// Bend toward the board so a shot down a row doesn't run through every portrait.
function path(from, to, middle, scale) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const distance = Math.hypot(dx,dy);
  if (!distance) return null;
  const offset = (dx * (middle.y-from.y) - dy * (middle.x-from.x)) / distance;
  const bend = Math.sign(offset) * Math.min(.56, 2*Math.abs(offset)/distance, Math.sqrt(78*scale/distance));
  const control = {x:(from.x+to.x)/2 - dy*bend, y:(from.y+to.y)/2 + dx*bend};
  return {from,to,control,scale};
}

function placeArrows() {
  // Both the fixed SVG and DOM rectangles are in viewport coordinates, even
  // when the phone's table is rotated. The SVG survives table.replaceChildren().
  if (!arrows.length) return;
  const middle = center(table);
  const seats = new Map();
  for (const player of table.querySelectorAll('.fighter[data-seat]')) {
    seats.set(Number(player.dataset.seat), center(player.querySelector('.fighter-frame') || player));
  }
  const scale = Math.max(.55,Math.min(1.25,Math.min(innerWidth,innerHeight)/650));
  for (const arrow of arrows) {
    const from = seats.get(arrow.source), to = seats.get(arrow.target);
    arrow.path = from && to && middle ? path(from,to,middle,scale) : null;
    if (!arrow.path) continue;
    arrow.origin.setAttribute('cx',from.x);
    arrow.origin.setAttribute('cy',from.y);
    arrow.origin.setAttribute('r',scale*4);
    arrow.impact.setAttribute('cx',to.x);
    arrow.impact.setAttribute('cy',to.y);
  }
}

function paint({group,tail,head,impact,path:{from,to,control,scale}}, age) {
  // Split the quadratic at the current time. The last segment also gives
  // the direction of the arrowhead, without a layout read on every frame.
  const t = 1 - (1 - Math.min(1,age/travel)) ** 2, u = 1-t;
  const cx = u*from.x + t*control.x, cy = u*from.y + t*control.y;
  const dx = u*control.x + t*to.x - cx, dy = u*control.y + t*to.y - cy;
  const x = cx+t*dx, y = cy+t*dy;
  const angle = Math.atan2(dy,dx);
  const size = scale * Math.min(1,age/90);
  const nx = -Math.sin(angle)*size*3, ny = Math.cos(angle)*size*3;
  tail.setAttribute('d',`M${from.x} ${from.y} Q${cx} ${cy} ${x+nx} ${y+ny} L${x-nx} ${y-ny} Q${cx} ${cy} ${from.x} ${from.y}Z`);
  head.setAttribute('transform',`translate(${x} ${y}) rotate(${angle*180/Math.PI}) scale(${size})`);
  if (age >= travel) {
    const p = (age-travel)/(lifetime-travel);
    impact.setAttribute('r',scale*(4+32*Math.sqrt(p)));
    group.style.opacity = Math.min(1,(1-p)*1.45);
  }
}

function animate(now) {
  arrows = arrows.filter(arrow => {
    const age = now - arrow.start;
    if (!arrow.path || age >= lifetime) {
      arrow.group.remove();
      return false;
    }
    if (age > 0) paint(arrow,age);
    return true;
  });
  if (arrows.length) frame = requestAnimationFrame(animate);
  else clear();
}

export function syncCardUseEffects(container, game) {
  if (gameId !== game?.voiceGameId || (gameId && table !== container)) connect(container,game?.voiceGameId);
  if (!table || document.hidden) return;
  const events = game.cardUseEvents || [];
  // On first load or return from the background, consume the snapshot silently.
  const latest = events.at(-1)?.id ?? 0;
  if (cursor == null) cursor = latest;
  if (latest > cursor) {
    if (!reducedMotion.matches) {
      const fresh = events.filter(event => event.id > cursor &&
        (game.serverNow == null || event.at == null || game.serverNow - event.at <= 2500));
      if (fresh.length) mergeEvents(fresh);
    }
    cursor = latest;
  }
  if (!arrows.length) return;
  placeArrows();
  if (frame == null) frame = requestAnimationFrame(animate);
}
