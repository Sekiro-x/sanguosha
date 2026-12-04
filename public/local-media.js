// The server inventories optional files on startup. Never probe for individual assets.
async function readInventory() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch('/api/local-media', {cache:'no-store', signal:controller.signal});
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  } finally {
    clearTimeout(timeout);
  }
}

const inventory = await readInventory();
const files = key => new Set(Array.isArray(inventory?.[key]) ? inventory[key] : []);
const portraits = files('portraits');
const fallbackPortraits = files('fallbackPortraits');
const cards = files('cards');
export const hasVoiceCatalog = inventory?.voices === true;

export function cardImageUrl(key) {
  return cards.has(key) ? '/art/wiki-cards/' + encodeURIComponent(key) + '.webp' : null;
}

export function portraitImage(name, {lazy = false, label = '', onLoad} = {}) {
  const holder = document.createElement('span');
  holder.className = 'hero-likeness';
  holder.dataset.seal = Array.from(name || '将').slice(-2).join('');
  if (label) {
    holder.setAttribute('role', 'img');
    holder.setAttribute('aria-label', label);
  } else {
    holder.setAttribute('aria-hidden', 'true');
  }
  const filename = encodeURIComponent(name) + '.webp';
  const sources = [];
  if (portraits.has(name)) sources.push({url:'/art/wiki-portraits/' + filename, wiki:true});
  if (fallbackPortraits.has(name)) sources.push({url:'/art/portraits/' + filename, wiki:false});
  if (!sources.length) return holder;

  const img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  if (lazy) img.loading = 'lazy';
  let index = 0;
  img.onload = () => {
    holder.classList.add('has-image');
    onLoad?.(sources[index]);
  };
  img.onerror = () => {
    if (++index < sources.length) img.src = sources[index].url;
    else img.remove();
  };
  holder.append(img);
  img.src = sources[0].url;
  return holder;
}
