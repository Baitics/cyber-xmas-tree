// Only the gift fields below are shared. In particular, do not serialize the
// studio state, the document, the doodle or network configuration.
export function installPostbox(engine, closeDrawer, renderSongs) {
  const modal = document.createElement('dialog');
  modal.id = 'pinefall-letter';
  modal.setAttribute('aria-labelledby', 'pinefall-title');
  modal.innerHTML = `
    <form method="dialog">
      <button class="dismiss" aria-label="关闭贺卡">×</button>
      <div class="stationery">
        <svg width="50" height="56" viewBox="0 0 50 56" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">
          <path d="m25 1 2 5 5 .5-4 3 1 5-4-3-4 3 1-5-4-3 5-.5Z" fill="#bc873e" stroke="none"/>
          <path d="M25 15 14 26h7L9 37h9L4 48q21 6 42 0L32 37h9L29 26h7ZM25 51v5M17 42q11 0 16-6"/>
          <path d="M6 21h8m-4-4v8m29-8h6m-3-3v6" stroke="#be9037"/>
        </svg>
        <h2 id="pinefall-title">Merry Christmas</h2>
        <input name="recipient" aria-label="收件人" maxlength="16" placeholder="收件人">
        <textarea name="wish" rows="3" maxlength="64" aria-label="祝福语" placeholder="写下圣诞祝福"></textarea>
        <input name="sender" aria-label="署名" maxlength="16" placeholder="署名（可选）">
        <small>PINEFALL &nbsp; ✧ &nbsp; DEC 25</small>
      </div>
      <div class="buttons">
        <button type="button" name="send">点亮屏幕</button>
        <button type="button" name="share">复制贺卡链接</button>
        <button type="button" name="enter" hidden>听着音乐，走进小镇</button>
      </div>
      <p role="status"></p>
    </form>`;
  document.body.append(modal);
  const controls = modal.querySelector('form').elements;
  const { recipient, wish, sender, send, share, enter } = controls;
  const status = modal.querySelector('p');
  const { state } = engine;
  const display = (received) => {
    closeDrawer();
    send.hidden = share.hidden = received;
    enter.hidden = !received;
    for (const field of [recipient, wish, sender]) field.readOnly = received;
    status.textContent = received ? '' : '链接含卡片文字、灯光和选曲，请只分享给收礼人。';
    modal.showModal();
    (received ? enter : recipient).focus();
  };
  function gift() {
    const data = {
      to: recipient.value.trim() || 'FOR YOU',
      wish: wish.value.trim() || 'Merry Christmas!',
      from: sender.value.trim(),
      effect: state.effect,
      song: state.song,
    };
    if (state.customActive) data.colors = state.customColors;
    return data;
  }
  function screen(data) {
    const name = document.getElementById('inpName'),
      msg = document.getElementById('inpMsg');
    name.value = state.name = data.to;
    msg.value = state.msg = Array.from(data.wish.replace(/\s+/gu, ' ')).slice(0, msg.maxLength).join('');
    state.page = 0;
    engine.oled.draw(0);
  }
  send.onclick = async () => {
    const d = gift();
    screen(d);
    status.textContent =
      d.wish.length > state.msg.length ? '屏幕显示祝福开头，贺卡保留全文。' : '已点亮树下屏幕。';
    if (engine.cmdChar)
      status.textContent += (await engine.sendCard()) ? ' 已发送至实体树。' : ' 实体树发送失败。';
  };
  share.onclick = async () => {
    const link = new URL(location.pathname, location.origin);
    link.searchParams.set('world', 'pinefall');
    link.hash = 'card=' + encodeURIComponent(JSON.stringify(gift()));
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = '已复制专属贺卡链接。';
    } catch {
      window.prompt('复制贺卡链接', link.href);
    }
  };
  enter.onclick = () => {
    modal.close();
    engine.startMusic();
  };
  return {
    open() {
      if (!recipient.value && state.name !== 'FOR YOU') recipient.value = state.name;
      if (!wish.value && state.msg !== 'Merry Christmas!') wish.value = state.msg;
      display(false);
    },
    receive() {
      const hash = location.hash;
      if (!hash.startsWith('#card=') || hash.length > 5000) return;
      let d;
      try {
        d = JSON.parse(decodeURIComponent(hash.slice(6)));
      } catch {
        return;
      }
      if (!d || typeof d !== 'object') return;
      for (const [key, input] of [
        ['to', recipient],
        ['wish', wish],
        ['from', sender],
      ]) {
        if (typeof d[key] !== 'string' || d[key].length > input.maxLength) return;
      }
      if (
        !Number.isInteger(d.song) ||
        d.song < 0 ||
        d.song > 3 ||
        !Number.isInteger(d.effect) ||
        d.effect < 0 ||
        d.effect > 7
      )
        return;
      if (d.colors !== undefined) {
        if (
          !Array.isArray(d.colors) ||
          d.colors.length !== 15 ||
          !d.colors.every(
            (c) => Array.isArray(c) && c.length === 3 && c.every((x) => Number.isInteger(x) && x >= 0 && x <= 255),
          )
        )
          return;
        state.customColors = d.colors;
        state.customActive = true;
      }
      recipient.value = d.to;
      wish.value = d.wish;
      sender.value = d.from;
      state.song = d.song;
      state.effect = d.effect;
      engine.onSkyUpdate();
      renderSongs();
      screen(d);
      // The ordinary "share scene" button should never forward a personal note.
      history.replaceState(null, '', location.pathname + location.search);
      display(true);
    },
  };
}
