import {renderHeroes, renderHeroDetail} from './guide-heroes.js';
import {renderDeck} from './guide-deck.js';
import {publicCardFace} from './battle-cards.js';
import {galleryClassicId, portraitImage} from './local-media.js';

const modes = {identity:'身份场', landlord:'斗地主', duel:'1V1'};
const rules = {
  identity:[
    '主公先从五名候选中选一名，立即亮将。其余玩家看到主公的武将后，同时从各自的三名候选中选一名。全员确认后一起亮将，其他玩家的身份仍然保密。',
    '支持五人或八人。主忠消灭所有反贼和内奸获胜。主公阵亡时，若只剩内奸则内奸独胜，否则反贼阵营获胜。击败反贼摸三张。主公误杀忠臣，弃掉所有手牌和装备。'
  ],
  landlord:[
    '三人叫分确定地主。地主先从五名候选中选一名，立即亮将。两名农民看到地主的武将后，同时从各自的三名候选中选一名，双方确认后一起亮将。',
    '地主先行动，一人对抗两名农民，阵营共同胜负。地主体力上限加一。飞扬可弃两张手牌清空自己的判定区。跋扈使地主本回合摸牌阶段多摸一张、出牌阶段可多用一张杀。'
  ],
  duel:[
    '双方同时盲选，各自从三名候选中选一名。先确认的一方等待对手，双方都确认后才同时亮将。',
    '一号位忠臣先行，二号位反贼后行，击败对手即胜。先手首回合的摸牌阶段少摸一张。'
  ]
};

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
  let mode = activeMode;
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
        const common = '每名角色起手四张。回合依次经过准备、判定、摸牌、出牌、弃牌和结束阶段。体力降到零或更低时，从当前回合角色开始依次求桃。';
        const headings = ['选将','对局与胜负','回合流程'];
        body.replaceChildren(...[...rules[mode],common].map((text,index) => {
          const section = document.createElement('section');
          const title = document.createElement('h3');
          title.textContent = headings[index];
          const paragraph = document.createElement('p');
          paragraph.textContent = text;
          section.append(title,paragraph);
          return section;
        }));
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
      for (const [id,name] of Object.entries(modes)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = name;
        button.dataset.mode = id;
        button.setAttribute('aria-pressed',String(id === mode));
        button.onclick = () => {
          if (mode === id) return;
          mode = id;
          for (const item of modeGroup.children) item.setAttribute('aria-pressed',String(item === button));
          display();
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

    if (page === 'rules') {
      display();
      return;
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
