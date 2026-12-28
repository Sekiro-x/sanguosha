import {CARD_ART} from './card-art.js';

// The host serves the skin catalog and resolves each image from local files or its cache.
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

export const hasCustomMusic = inventory?.customMusic === true;
export const gwynMusic = inventory?.gwynMusic ?? [];
export const hasVoiceCatalog = inventory?.voices === true;

export function skinChoices(hero) {
  return inventory.skinOptions?.[hero] || [{id:'classic',name:'经典形象'}];
}

export function galleryClassicId(hero) {
  return skinChoices(hero).find(skin => skin.id === 'classic-standard')?.id ?? 'classic';
}

export function cardImageUrl(key) {
  return Object.hasOwn(CARD_ART,key) ? '/api/card-image?key=' + encodeURIComponent(key) : null;
}

export function portraitImage(name, {skinId = 'classic', lazy = false, label = '', noticeTarget} = {}) {
  const holder = document.createElement('span');
  holder.className = 'hero-likeness';
  holder.dataset.seal = Array.from(name || '将').slice(-2).join('');
  if (label) {
    holder.setAttribute('role','img');
    holder.setAttribute('aria-label',label);
  } else {
    holder.setAttribute('aria-hidden','true');
  }
  const options = skinChoices(name);
  const selected = options.find(skin => skin.id === skinId);
  const artId = selected?.portraitSkinId ?? skinId;
  // Try the selected portrait first, then the corresponding edition's classic art.
  const candidates = [...new Set([artId,selected?.fallbackClassicId ?? 'classic','classic'])];
  const img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  if (lazy) img.loading = 'lazy';
  let index = 0;
  function requestPortrait() {
    const query = new URLSearchParams({hero:name,skin:candidates[index],file:'portrait'});
    img.src = '/api/skin-asset?' + query;
  }
  function showNotice(message) {
    const notice = noticeTarget || document.createElement('small');
    notice.classList.add('portrait-notice');
    notice.textContent = message;
    if (!noticeTarget) holder.append(notice);
    holder.title = message;
    if (label) holder.setAttribute('aria-label',label + '，' + message);
  }
  img.onload = () => {
    holder.classList.add('has-image');
    const shownId = candidates[index];
    if (shownId !== skinId) {
      const shownName = options.find(skin => skin.id === shownId)?.name ?? '经典形象';
      showNotice((selected?.portraitFallback && index === 0 ? '此款暂无立绘' : '立绘加载失败') + '，显示' + shownName);
    }
  };
  img.onerror = () => {
    if (++index < candidates.length) requestPortrait();
    else {
      img.remove();
      showNotice('立绘暂时无法加载');
    }
  };
  holder.append(img);
  requestPortrait();
  return holder;
}
