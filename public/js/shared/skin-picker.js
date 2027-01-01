export function skinPicker(skins, currentId, onChange) {
  const current = skins.find(skin => skin.id === currentId) || skins[0];
  const editable = onChange && skins.length > 1;
  const field = document.createElement(editable ? 'label' : 'div');
  field.className = 'skin-picker';
  const caption = document.createElement('span');
  caption.textContent = '武将皮肤';
  field.append(caption);
  if (editable) {
    const select = document.createElement('select');
    select.dataset.control = 'select-skin';
    for (const skin of skins) select.add(new Option(skin.name, skin.id));
    select.value = current.id;
    select.addEventListener('change', () => onChange(select.value, select));
    field.append(select);
  } else {
    const name = document.createElement('strong');
    name.textContent = current.name;
    field.append(name);
  }
  return field;
}
