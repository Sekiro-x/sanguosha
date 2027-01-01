import {modeNames} from '../shared/modes.js';
import {renderHeroes, renderHeroDetail} from './guide-heroes.js';
import {renderDeck} from './guide-deck.js';
import {publicCardFace} from '../battle/battle-cards.js';
import {galleryClassicId, portraitImage} from '../shared/local-media.js';

const rules = {
  identity:[
    '房间最多八人，至少四人入座后由房主开始。系统按实际入座人数分配身份，随机选出主公。只有主公公开身份并率先行动。',
    '主公先从五名候选中选一名，立即亮将。其余玩家看到主公的武将后，同时从各自的三名候选中选一名，全员确认后一起亮将。候选只从房主选定的武将包中抽取。四人局主公不额外增加体力。五至八人局，主公体力和上限各加一。',
    '主公与忠臣消灭所有反贼和内奸获胜。主公阵亡时，若内奸是唯一存活的角色，则内奸独自获胜，否则反贼阵营获胜。击败反贼摸三张牌。主公误杀忠臣，弃置所有手牌和装备。'
  ],
  landlord:[
    '三人依次竞叫地主，叫分最高者成为地主，另外两人为农民。叫到三分立即结束竞叫。若无人叫分，首位竞叫的玩家成为地主。',
    '叫分时可查看自己的三名备选武将。地主额外获得两名候选，先从五人中选一人亮将。两名农民看到地主的武将后，同时从各自的三名候选中选将，确认后一起亮将。',
    '地主先手，体力和上限各加一。飞扬允许地主在判定阶段弃两张手牌，清空自己的判定区。跋扈使地主摸牌阶段多摸一张，出牌阶段可多用一张杀。地主击败两名农民获胜，地主阵亡则两名农民共同获胜。'
  ],
  duel:[
    '两人对战，一号位忠臣先手，二号位反贼后手。',
    '双方同时盲选，各从三名候选中选择一位武将。先确认的一方等待对手，双方确认后才同时亮将。',
    '先手的首个摸牌阶段少摸一张牌。击败对手即获胜。'
  ]
};
const turnRules = '每名角色起手四张。回合依次经过准备、判定、摸牌、出牌、弃牌和结束阶段。体力降到零或更低时，从当前回合角色开始依次求桃。';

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
  let mode = Object.hasOwn(modeNames,activeMode) ? activeMode : 'identity';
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
        const deck = mode === 'duel' ? '1V1 牌堆' : '军争牌堆';
        const flow = '使用' + deck + '，共 ' + data.decks[mode].total + ' 张。' + turnRules;
        body.replaceChildren(...[...rules[mode],flow].map((text,index) => {
          const section = document.createElement('section');
          const title = document.createElement('h3');
          title.textContent = headings[index];
          const paragraph = document.createElement('p');
          paragraph.textContent = text;
          section.append(title,paragraph);
          return section;
        }));
        if (mode !== 'identity') return;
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
        renderDeck(body,data.decks[mode]);
      } else if (data) {
        renderHeroes(filters,body,data.heroes,openHero);
      }
    }

    if (page !== 'heroes') {
      filters.className = 'guide-mode-bar';
      const modeGroup = document.createElement('div');
      modeGroup.className = 'guide-modes';
      modeGroup.setAttribute('role','group');
      modeGroup.setAttribute('aria-label','玩法');
      filters.append(modeGroup);
      for (const [id,name] of Object.entries(modeNames)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = name;
        button.dataset.mode = id;
        button.setAttribute('aria-pressed',String(id === mode));
        button.onclick = () => {
          if (mode === id) return;
          mode = id;
          for (const item of modeGroup.children) item.setAttribute('aria-pressed',String(item === button));
          if (data) display();
        };
        modeGroup.append(button);
      }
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
