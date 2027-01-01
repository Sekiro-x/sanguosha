import { $, dialog, modal, notify } from './dialogs.js';
import { request } from './network.js';

export function createInviteDialog(getSession) {
  let availableUrls = [];
  async function copyInvite() {
    if (!getSession()) return;
    const local = ['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(location.hostname);
    if (local && !availableUrls.length) {
      try { availableUrls = (await request('/api/info')).urls; } catch {}
    }
    if (local && !availableUrls.length) { notify('未找到局域网地址，请连接 Wi-Fi 后再试。'); return; }
    const origins = local ? availableUrls : [location.origin];
    const links = origins.map(origin => {
      const invite = new URL(origin);
      invite.searchParams.set('room', getSession().code);
      return invite.href;
    });
    if (links.length === 1 && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(links[0]);
        notify('邀请链接已复制，发给同一 Wi-Fi 下的好友即可。');
        return;
      } catch { /* 在局域网 HTTP 页面上可改用手动复制。 */ }
    }
    const picker = links.length > 1 ? '<label>房主的 Wi-Fi 地址<select id="invite-network"></select></label>' : '';
    modal('<h2 id="dialog-title">邀请好友</h2><p>将以下链接发给同一 Wi-Fi 下的好友。</p>' + picker +
      '<label>邀请链接<input id="invite-url" readonly></label><button class="cta secondary" type="button" id="copy-link">复制链接</button>');
    const input = $('#invite-url');
    input.value = links[0];
    if (links.length > 1) {
      const select = $('#invite-network');
      for (const link of links) select.add(new Option(new URL(link).host, link));
      select.onchange = () => { input.value = select.value; };
    }
    input.select();
    $('#copy-link').onclick = () => {
      input.select();
      if (document.execCommand('copy')) { dialog.close(); notify('邀请链接已复制'); }
      else notify('请长按或按 Ctrl+C 复制选中的链接。');
    };
  }
  return copyInvite;
}
