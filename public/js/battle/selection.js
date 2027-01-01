import { button } from './battle-ui.js';

// A skill cost or discard is one decision. The click order is also the card order.
export function planCardSet(container,game,send,restored) {
  const {discardRequired:required} = game;
  const {min,max,cancelLabel,maxSum} = game.cardSelection ?? {min:required,max:required};
  const options = new Map(game.options.map(o => [o.value,o]));
  const picked = new Set((restored || []).filter(id => options.has(id)));
  let sending = false;
  const accept = button(required ? '确定弃牌' : '确定','battle-btn primary-action',() => confirm(false),'confirm-card');
  const cancel = button(cancelLabel || '取消','battle-btn',() => {
    if (cancelLabel) return confirm(true);
    picked.clear();
    paint();
  },'cancel-card');

  function total() {
    return [...picked].reduce((sum,id) => sum + options.get(id).rank,0);
  }
  function canAdd(id) {
    if (!options.has(id) || picked.size >= max) return false;
    const option = options.get(id);
    if (maxSum != null && option.rank + total() > maxSum) return false;
    return !option.conflicts?.some(other => picked.has(other));
  }
  function pickCard(id) {
    if (sending) return;
    if (picked.has(id)) picked.delete(id);
    else if (canAdd(id)) picked.add(id);
    paint();
  }

  async function confirm(skip) {
    if (sending || (!skip && picked.size < min)) return;
    sending = true;
    paint();
    try { await send({type:'choose',value:skip ? [] : [...picked]}); }
    finally {
      sending = false;
      if (container.isConnected) paint();
    }
  }

  function paint() {
    const planning = container.querySelector('.card-planning');
    if (planning.hidden) {
      planning.hidden = false;
      planning.append(accept,cancel);
    }
    let status = '已选 ' + picked.size + ' / ' + max + ' 张';
    if (min > 1 && min !== max) status += ' · 至少 ' + min + ' 张';
    if (maxSum != null) status += ' · 点数 ' + total() + ' / ' + maxSum;
    container.querySelector(required ? '.command-prompt' : '.command-state h2').textContent = status;
    if (!min) accept.textContent = picked.size ? '确定' : '不选';
    accept.disabled = sending || picked.size < min;
    cancel.disabled = sending || (!cancelLabel && !picked.size);
    const order = [...picked];
    for (const card of container.querySelectorAll('[data-card]')) {
      const id = card.dataset.card;
      const chosen = picked.has(id);
      if (card.classList.contains('bcard')) card.classList.toggle('bcard--chosen',chosen);
      if (card.classList.contains('selection-option')) card.dataset.order = chosen ? order.indexOf(id) + 1 : '';
      card.setAttribute('aria-pressed',String(chosen));
      card.disabled = sending || (!chosen && !canAdd(id));
    }
  }
  return {paint, pickCard, pickSeat:() => false, current:() => [...picked]};
}

// A preview belongs to one server prompt. Only confirm submits its chosen option.
export function planCards(container,view,options,byCard,byTarget,send,restored) {
  const {game} = view;
  let plan = restored || null;
  let sending = false;

  function uses() {
    if (!plan) return [];
    if (plan.from === 'card') return byCard.get(plan.key) || [];
    if (plan.from === 'seat') return byTarget.get(plan.key) || [];
    return options.filter(o => o.card != null && !byCard.has(o.card) && !Number.isInteger(o.target));
  }
  function selected() { return uses().find(o => o.value === plan?.value); }
  if (plan && (!uses().length || (plan.value != null && !selected()))) plan = null;
  if (plan?.targetChoice != null && !selected()?.targetChoices?.some(t => t.value === plan.targetChoice)) {
    plan = {...plan,targetChoice:null};
  }

  function previewUse(from,key,option) {
    // Count all choices, including alternatives such as recasting 铁索连环.
    const targets = option?.targetChoices;
    const only = targets?.length === 1 ? targets[0] : null;
    return {from,key,value:option?.value ?? null,targetChoice:Number.isInteger(only?.target) ? only.value : null};
  }
  function pick(from,key,choices) {
    if (sending || !choices?.length) return;
    if (plan?.from === from && plan.key === key) plan = null;
    else plan = previewUse(from,key,choices.length === 1 ? choices[0] : null);
    paint();
  }
  function pickSeat(seat) {
    const preview = selected()?.targetChoices;
    if (preview) {
      const target = preview.find(t => t.target === seat);
      if (!target) return false;
      if (!sending) {
        plan = {...plan,targetChoice:plan.targetChoice === target.value ? null : target.value};
        paint();
      }
      return true;
    }
    if (!byTarget.has(seat)) return false;
    pick('seat',seat,byTarget.get(seat));
    return true;
  }
  function clear() {
    if (sending) return;
    const controlId = plan.from === 'option' ? 'choice-' + plan.key : plan.from + '-' + plan.key;
    plan = null;
    paint();
    for (const control of container.querySelectorAll('[data-control]')) {
      if (control.dataset.control === controlId) control.focus({preventScroll:true});
    }
  }
  async function confirm() {
    const option = selected();
    if (sending || !option || (option.targetChoices && plan.targetChoice == null)) return;
    sending = true;
    const payload = {type:'choose',value:option.value};
    if (plan.targetChoice != null) payload.targetChoice = plan.targetChoice;
    paint();
    try { await send(payload); }
    finally {
      sending = false;
      if (container.isConnected) paint();
    }
  }

  function paint() {
    const option = selected();
    const targetChoices = option?.targetChoices;
    const target = targetChoices?.find(t => t.value === plan.targetChoice);
    const allowed = targetChoices ? new Set(targetChoices.map(t => t.target).filter(Number.isInteger)) : byTarget;
    const pickedSeat = target?.target ?? option?.target ?? (plan?.from === 'seat' ? plan.key : null);
    const pickedCard = plan?.from === 'card' ? plan.key : option?.card;
    container.classList.toggle('choosing-target',allowed.size > 0);
    for (const card of container.querySelectorAll('.hand-dock [data-card]')) {
      const chosen = card.dataset.card === pickedCard;
      if (card.classList.contains('bcard')) card.classList.toggle('bcard--chosen',chosen);
      card.setAttribute('aria-pressed',String(chosen));
    }
    for (const fighter of container.querySelectorAll('.fighter[data-seat]')) {
      const seat = Number(fighter.dataset.seat);
      const available = allowed.has(seat), chosen = available && pickedSeat === seat;
      fighter.classList.toggle('targetable',available);
      fighter.classList.toggle('target-chosen',chosen);
      fighter.querySelector('.fighter-choice').textContent = chosen ? '已选目标' : available ? '可选目标' : '';
      const caption = fighter.querySelector('.fighter-caption');
      caption.setAttribute('aria-label',(available ? '选择目标，' : '查看') + fighter.dataset.seatLabel);
      if (available) caption.setAttribute('aria-pressed',String(chosen));
      else caption.removeAttribute('aria-pressed');
    }
    const choices = container.querySelector('.command-options');
    const planning = container.querySelector('.card-planning');
    const prompt = container.querySelector('.command-prompt');
    choices.hidden = !!plan;
    planning.hidden = !plan;
    const lastFocus = planning.contains(document.activeElement) && document.activeElement.dataset.control;
    planning.replaceChildren();
    for (const skill of container.querySelectorAll('.skill-button.available')) skill.disabled = !!plan;
    if (!plan) {
      if (prompt) prompt.textContent = game.promptKind === 'playMenu' ? '' : game.prompt;
      return;
    }

    const variants = uses();
    if (variants.length > 1) {
      for (const use of variants) {
        const control = button(use.label,'battle-btn plan-use',() => {
          plan = previewUse(plan.from,plan.key,use);
          paint();
        },'card-use-' + use.value);
        control.setAttribute('aria-pressed',String(option === use));
        control.disabled = sending;
        planning.append(control);
      }
    }
    for (const extra of targetChoices || []) {
      if (Number.isInteger(extra.target)) continue;
      const control = button(extra.label,'battle-btn plan-use',() => {
        plan = {...plan,targetChoice:plan.targetChoice === extra.value ? null : extra.value};
        paint();
      },'card-target-' + extra.value);
      control.setAttribute('aria-pressed',String(target === extra));
      control.disabled = sending;
      planning.append(control);
    }
    if (prompt) {
      if (!option) prompt.textContent = plan.from === 'card' ? '请选择这张牌的用途。' : '请选择对该角色的操作。';
      else if (target) prompt.textContent = option.label + ' → ' + target.label;
      else if (targetChoices) prompt.textContent = option.label + ' · 请选择目标' + (targetChoices.some(t => !Number.isInteger(t.target)) ? '或其他用途' : '');
      else prompt.textContent = '已选：' + option.label;
    }
    const accept = button('确定','battle-btn primary-action',confirm,'confirm-card');
    accept.disabled = sending || !option || (!!targetChoices && !target);
    const cancel = button('取消','battle-btn',clear,'cancel-card');
    cancel.disabled = sending;
    planning.append(accept,cancel);
    if (lastFocus) {
      for (const control of planning.children) {
        if (!control.disabled && control.dataset.control === lastFocus) control.focus({preventScroll:true});
      }
    }
  }
  return {paint,pickSeat,pickCard:id => pick('card',id,byCard.get(id)),pickOption:o => pick('option',o.value,[o]),current:() => plan};
}
