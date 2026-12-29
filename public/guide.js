import {renderHeroes, renderHeroDetail} from './guide-heroes.js';
import {renderDeck} from './guide-deck.js';
import {publicCardFace} from './battle-cards.js';
import {galleryClassicId, portraitImage} from './local-media.js';

const rules = [
  '房间最多十人，至少四人入座后由房主开始，以实际入座人数分配身份。只有主公公开身份，主公从随机座位中产生，并从主公开始行动。',
  '主公先从五名候选中选一名，立即亮将。其余玩家看到主公的武将后，同时选将：四至九人局三选一，十人局二选一，全员确认后一起亮将。候选只从房主选定的武将包中抽取。四人局主公不额外增加体力；五至十人局，主公体力和上限各加一。',
  '主公与忠臣消灭所有反贼和内奸获胜。主公阵亡时，若只剩一名内奸，该内奸独自获胜；否则反贼阵营获胜。十人局两名内奸各自为战，不能共同获胜。击败反贼摸三张牌；主公误杀忠臣，弃置所有手牌和装备。',
  '使用军争牌堆，每名角色起手四张。回合依次经过准备、判定、摸牌、出牌、弃牌和结束阶段。体力降到零或更低时，从当前回合角色开始依次求桃。'
];

const titles = {home:'图鉴', heroes:'武将', deck:'牌表', rules:'玩法规则'};
let reference;

function readReference(request) {
  // Both sections share the same host data, including while the first request is in flight.
  reference ??= request('/api/guide').catch(error => {
    reference = null;
    throw error;
  });
  return reference;
}

function catalogCover(page) {
  const art = document.createElement('div');
  art.className = 'guide-cover';
  art.setAttribute('aria-hidden','true');
  if (page === 'heroes') {
    for (const hero of ['曹操','关羽','周瑜']) art.append(portraitImage(hero,{skinId:galleryClassicId(hero)}));
  } else {
    art.append(publicCardFace({kind:'shan', suit:'heart', rank:2}),
      publicCardFace({kind:'tao', suit:'heart', rank:3}),
      publicCardFace({kind:'sha', suit:'spade', rank:7}));
  }
  return art;
}

export function showGuide(modal, request, activeMode, initialPage = 'home') {
  const host = modal(`<section class="guide-shell">
    <header class="guide-heading">
      <button class="guide-back" type="button" hidden><span aria-hidden="true">‹</span>返回图鉴</button>
      <h2 id="dialog-title" tabindex="-1">图鉴</h2>
    </header>
    <div class="guide-page"></div>
  </section>`);
  const shell = host.querySelector('.guide-shell');
  const heading = shell.querySelector('h2');
  const back = shell.querySelector('.guide-back');
  const pageArea = shell.querySelector('.guide-page');
  const dialog = host.closest('dialog');
  let stopAudio;
  function cleanup() {
    stopAudio?.();
    stopAudio = undefined;
  }
  dialog.addEventListener('close',cleanup,{once:true});

  function setHeading(page,title,backLabel,onBack) {
    shell.dataset.page = page;
    heading.textContent = title;
    back.hidden = page === 'home';
    back.lastChild.textContent = backLabel;
    back.onclick = onBack;
  }

  function navigate(page, from) {
    cleanup();
    pageArea.replaceChildren();
    const returnToDeck = page === 'rules' && from === 'deck';
    function sectionHeading() {
      setHeading(page,titles[page],returnToDeck ? '返回牌表' : '返回图鉴',
        () => navigate(returnToDeck ? 'deck' : 'home', page));
    }
    sectionHeading();
    if (page === 'home') {
      const menu = document.createElement('nav');
      menu.className = 'guide-menu';
      menu.setAttribute('aria-label','图鉴分类');
      for (const id of ['heroes','deck']) {
        const entry = document.createElement('div');
        entry.className = 'guide-entry guide-entry-' + id;
        const button = document.createElement('button');
        button.type = 'button';
        const label = document.createElement('span');
        label.textContent = titles[id];
        button.append(label);
        button.dataset.section = id;
        button.onclick = () => navigate(id);
        entry.append(catalogCover(id), button);
        menu.append(entry);
      }
      pageArea.append(menu);
      (menu.querySelector(`[data-section="${from}"]`) || menu.querySelector('button')).focus();
      return;
    }

    const filters = document.createElement('div');
    const body = document.createElement('div');
    body.id = 'guide-body';
    pageArea.append(filters,body);
    heading.focus();
    let data;

    function openHero(hero,cover) {
      const scroll = body.scrollTop;
      const dialogScroll = dialog.scrollTop;
      const detail = document.createElement('div');
      detail.id = 'guide-body';
      pageArea.replaceChildren(detail);
      setHeading('hero', hero.name, '返回武将列表', () => {
        cleanup();
        sectionHeading();
        pageArea.replaceChildren(filters,body);
        body.scrollTop = scroll;
        dialog.scrollTop = dialogScroll;
        cover.focus({preventScroll:true});
      });
      stopAudio = renderHeroDetail(detail,hero);
      dialog.scrollTop = 0;
      heading.focus({preventScroll:true});
    }

    function display() {
      body.scrollTop = 0;
      if (page === 'rules') {
        const headings = ['人数与身份','选将与体力','对局与胜负','回合流程'];
        body.replaceChildren(...rules.map((text,index) => {
          const section = document.createElement('section');
          const title = document.createElement('h3');
          title.textContent = headings[index];
          const paragraph = document.createElement('p');
          paragraph.textContent = text;
          section.append(title,paragraph);
          return section;
        }));
        const table = document.createElement('table');
        table.className = 'identity-role-table';
        const caption = table.createCaption();
        caption.textContent = '身份配置';
        const header = table.createTHead().insertRow();
        const roles = ['主公','忠臣','反贼','内奸'];
        for (const text of ['人数',...roles]) {
          const cell = document.createElement('th');
          cell.scope = 'col'; cell.textContent = text; header.append(cell);
        }
        const rows = table.createTBody();
        for (const [count, identities] of Object.entries(data.identityRoles)) {
          const row = rows.insertRow();
          for (const value of [count,...roles.map(role => identities.filter(item => item === role).length)]) row.insertCell().textContent = value;
        }
        body.querySelector('section').append(table);
      } else if (data && page === 'deck') {
        renderDeck(body,data.decks.identity);
      } else if (data) {
        renderHeroes(filters,body,data.heroes,openHero);
      }
    }

    if (page !== 'heroes') {
      filters.className = 'guide-mode-bar';
      const label = document.createElement('span');
      label.textContent = '身份场 · 4—10 人';
      filters.append(label);
      if (page === 'deck') {
        const rulesButton = document.createElement('button');
        rulesButton.type = 'button';
        rulesButton.className = 'guide-rules-link';
        rulesButton.textContent = '玩法规则';
        rulesButton.onclick = () => navigate('rules','deck');
        filters.append(rulesButton);
      }
    }

    async function load() {
      const status = document.createElement('p');
      status.setAttribute('role','status');
      status.textContent = '正在读取图鉴…';
      body.replaceChildren(status);
      try {
        data = await readReference(request);
      } catch (error) {
        if (!body.isConnected || !dialog.open) return;
        status.textContent = error.message;
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'guide-retry';
        retry.textContent = '重新加载';
        retry.onclick = load;
        body.append(retry);
        return;
      }
      if (body.isConnected && dialog.open) {
        body.replaceChildren();
        display();
      }
    }
    void load();
  }

  navigate(initialPage);
}
