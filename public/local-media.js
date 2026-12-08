// The host provides the skin catalog and inventories any locally installed artwork.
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

export function skinChoices(hero) {
  return inventory.skinOptions?.[hero] || [{id:'classic',name:'经典形象'}];
}

export function cardImageUrl(key) {
  return cards.has(key) ? '/art/wiki-cards/' + encodeURIComponent(key) + '.webp' : null;
}

export function portraitImage(name, {skinId = 'classic', lazy = false, label = '', onLoad, onUnavailable} = {}) {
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
  const options = inventory.skinOptions?.[name];
  const skin = options?.find(option => option.id === skinId);
  const artId = skin?.portraitSkinId ?? skin?.id ?? 'classic';
  function addRemote(id) {
    const query = new URLSearchParams({hero:name,skin:id,file:'portrait'});
    sources.push({url:'/api/skin-asset?' + query, wiki:true, skinId:id});
  }
  if (artId !== 'classic') addRemote(artId);
  if (portraits.has(name)) {
    sources.push({url:'/art/wiki-portraits/' + filename, wiki:true, skinId:'classic'});
  }
  if (options) addRemote('classic');
  if (fallbackPortraits.has(name)) {
    sources.push({url:'/art/portraits/' + filename, wiki:false, skinId:null});
  }
  function showSeal() {
    if (label) holder.setAttribute('aria-label',label + '，显示武将名印');
    onUnavailable?.();
  }
  if (!sources.length) {
    showSeal();
    return holder;
  }

  const img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  if (lazy) img.loading = 'lazy';
  let index = 0;
  img.onload = () => {
    const picture = sources[index];
    holder.classList.add('has-image');
    if (label && picture.skinId !== skinId) {
      holder.setAttribute('aria-label',label + (picture.wiki ? '，显示经典形象立绘' : '，显示本地备用肖像'));
    }
    onLoad?.(picture);
  };
  img.onerror = () => {
    if (++index < sources.length) img.src = sources[index].url;
    else {
      img.remove();
      showSeal();
    }
  };
  holder.append(img);
  img.src = sources[0].url;
  return holder;
}
