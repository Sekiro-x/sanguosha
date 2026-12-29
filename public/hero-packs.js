let catalogRequest;

export function loadHeroPacks(request) {
  catalogRequest ??= request('/api/hero-packs').catch(error => {
    catalogRequest = null;
    throw error;
  });
  return catalogRequest;
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function heroPackPicker(catalog, {selected = catalog.defaultPacks, mode, capacity, expanded = false, onChange = () => {}}) {
  const packs = catalog.series.flatMap(series => series.packs);
  const chosen = new Set(selected);
  const inputs = new Map(), groups = [];
  const root = node('details', 'hero-pack-picker');
  root.open = expanded;
  const summary = node('summary', 'pack-picker-summary');
  const total = node('span', 'pack-total');
  summary.append(node('strong', '', '武将包'), total, node('span', 'pack-edit-hint', '选择'));
  const body = node('div', 'pack-picker-body');
  const shortcuts = node('div', 'pack-shortcuts');
  const list = node('div', 'pack-groups');
  list.setAttribute('aria-label', '按系列选择武将包');
  const hint = node('p', 'pack-count-hint');
  hint.setAttribute('role', 'status');
  let state;

  function update() {
    const ids = packs.filter(pack => chosen.has(pack.id)).map(pack => pack.id);
    const count = packs.reduce((sum, pack) => sum + (chosen.has(pack.id) ? pack.count : 0), 0);
    const minimum = catalog.minimumHeroes[mode][capacity];
    const message = count < minimum ? `当前 ${count} 名武将，本局至少需要 ${minimum} 名，请多选一些包。` : `已选 ${ids.length} 个包，共 ${count} 名武将。`;
    state = {ids, count, minimum, valid: count >= minimum, message};
    total.textContent = `${ids.length} 包 · ${count} 名`;
    hint.textContent = message;
    hint.classList.toggle('invalid', !state.valid);
    for (const [id, input] of inputs) input.checked = chosen.has(id);
    for (const {series, input, countLabel} of groups) {
      const selectedCount = series.packs.filter(pack => chosen.has(pack.id)).length;
      input.checked = selectedCount === series.packs.length;
      input.indeterminate = selectedCount > 0 && !input.checked;
      countLabel.textContent = `${selectedCount} / ${series.packs.length} 包`;
    }
    onChange(state);
  }

  for (const [label, ids] of [['恢复默认', catalog.defaultPacks], ['全选', packs.map(pack => pack.id)], ['清空', []]]) {
    const button = node('button', 'pack-shortcut', label);
    button.type = 'button';
    button.onclick = () => {chosen.clear(); ids.forEach(id => chosen.add(id)); update();};
    shortcuts.append(button);
  }

  for (const series of catalog.series) {
    const group = node('details', 'pack-series');
    const heading = node('summary', 'pack-series-heading');
    const label = node('label', 'pack-series-toggle');
    const input = node('input');
    input.type = 'checkbox';
    input.setAttribute('aria-label', '全部' + series.name + '武将包');
    label.append(input, node('span', '', series.name));
    // Checking the series and expanding its individual packs are separate actions.
    label.addEventListener('click', event => event.stopPropagation());
    input.onchange = () => {
      for (const pack of series.packs) input.checked ? chosen.add(pack.id) : chosen.delete(pack.id);
      update();
    };
    const countLabel = node('span', 'pack-series-count');
    heading.append(label, countLabel);
    const items = node('div', 'pack-items');
    for (const pack of series.packs) {
      const item = node('label', 'pack-option');
      const checkbox = node('input');
      checkbox.type = 'checkbox';
      checkbox.value = pack.id;
      checkbox.setAttribute('aria-label', pack.fullName);
      checkbox.onchange = () => {checkbox.checked ? chosen.add(pack.id) : chosen.delete(pack.id); update();};
      item.append(checkbox, node('span', '', pack.name), node('small', '', pack.count + '名'));
      inputs.set(pack.id, checkbox);
      items.append(item);
    }
    groups.push({series, input, countLabel});
    group.append(heading, items);
    list.append(group);
  }
  body.append(shortcuts, list, hint);
  root.append(summary, body);
  update();
  return {
    node: root,
    read: () => ({...state, ids: [...state.ids]}),
    setCapacity(value) {capacity = value; update();},
  };
}
