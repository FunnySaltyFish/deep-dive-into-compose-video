/* Review comments, loaded by boot.js when the URL has ?review.
   A floating button on the right opens a panel where reviewers leave comments on the current page.
   Comments are stored by the comment server (server/review.mjs), anchored to the page's first cue id,
   so they stay on the right page when plan.js reorders or inserts steps.
   The nickname and a random client id (to delete one's own comments) live in localStorage.
   ?review&admin=TOKEN once on a browser lets that browser mark comments done and delete any comment. */
(function () {
  const D = window.DECK;
  if (!D) return;
  const qs = new URLSearchParams(location.search);
  const API = window.REVIEW_API || new URL('api/comments', location.href.split('#')[0]).href;
  const store = {
    get: (k) => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
  };
  if (!store.get('talk.review.client')) store.set('talk.review.client', (crypto.randomUUID && crypto.randomUUID()) || String(Math.random()).slice(2) + Date.now());
  if (qs.get('admin')) {
    store.set('talk.review.admin', qs.get('admin'));
    qs.delete('admin');
    history.replaceState(null, '', location.pathname + '?' + qs.toString().replace(/=(&|$)/g, '$1') + location.hash);
  }
  const client = store.get('talk.review.client');
  const admin = store.get('talk.review.admin');
  const headers = () => ({ 'Content-Type': 'application/json', 'X-Review-Client': client, ...(admin ? { 'X-Review-Admin': admin } : {}) });

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stepIdx = new Map(D.steps.map((s, k) => [s.a, k]));
  const pageOf = (c) => (stepIdx.has(c.cue) ? stepIdx.get(c.cue) : Math.max(0, Math.min(D.steps.length - 1, (c.page || 1) - 1)));
  const ago = (ts) => {
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return '刚刚';
    if (s < 3600) return `${Math.floor(s / 60)} 分钟前`;
    if (s < 86400) return `${Math.floor(s / 3600)} 小时前`;
    const d = new Date(ts);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  };

  // ---------- DOM ----------
  const ball = h('button', '', `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 14h4.5"/></svg><span class="bd"></span>`);
  ball.id = 'reviewball';
  ball.title = '留言（C）';
  const P = h('div', '', `
    <div class="rhead">
      <div class="rtitle"><b>留言</b><span class="rpage"></span><button class="rbtn warm rnotes" title="显示本页要点与讲稿（N）">备注</button><button class="rbtn x rclose" title="收起（C）">×</button></div>
      <div class="rpoint"></div>
      <div class="rtabs"><button class="rbtn on" data-tab="page">本页</button><button class="rbtn" data-tab="all">全部 <span class="nall"></span></button></div>
    </div>
    <div class="rlist"></div>
    <div class="rform">
      <div class="rwho"></div>
      <textarea placeholder="对这一页的意见或建议…（⌘/Ctrl + Enter 发送，Esc 退出输入）" maxlength="2000"></textarea>
      <div class="rsend"><span class="rerr"></span><button class="rbtn rpost">发送</button></div>
    </div>`);
  P.id = 'review';
  document.body.append(ball, P);
  const $ = (s) => P.querySelector(s);
  if (matchMedia('(pointer: coarse)').matches) P.querySelector('textarea').placeholder = '对这一页的意见或建议…';
  const list = $('.rlist'), ta = $('textarea'), who = $('.rwho'), err = $('.rerr'), postBtn = $('.rpost');

  // ---------- state ----------
  let comments = [], tab = 'page', loadedOnce = false, loadError = '';
  const open = () => document.body.classList.contains('review-open');
  function setOpen(on) {
    if (!on && P.contains(document.activeElement)) document.activeElement.blur();
    document.body.classList.toggle('review-open', on);
    D.fit();
    store.set('talk.review.open', on ? '1' : '0');
    if (on) { refresh(); render(); }
  }

  async function refresh() {
    try {
      const r = await fetch(API, { headers: headers(), cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      comments = (await r.json()).comments || [];
      loadError = '';
    } catch (e) {
      loadError = `留言服务连不上（${e.message}）`;
    }
    loadedOnce = true;
    render();
  }

  function renderWho() {
    const name = store.get('talk.review.name');
    if (name) {
      who.innerHTML = `以 <b>${esc(name)}</b> 的身份留言 · <a>改名</a>${admin ? ' · 管理员' : ''}`;
      who.querySelector('a').onclick = () => { store.set('talk.review.name', ''); renderWho(); };
      ta.disabled = false;
    } else {
      who.innerHTML = '<input class="rname" maxlength="24" placeholder="第一次留言，先填个昵称（之后会记住）">';
      const inp = who.querySelector('input');
      let done = false;
      const save = () => { const v = inp.value.trim(); if (v && !done) { done = true; store.set('talk.review.name', v); renderWho(); ta.focus(); } };
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') save(); };
      inp.onblur = save;
    }
  }

  function card(c) {
    const mine = c.mine, d = h('div', 'rc' + (c.resolved ? ' done' : ''));
    const acts = [];
    if (admin) acts.push(`<a data-act="resolve">${c.resolved ? '重新打开' : '标为已处理'}</a>`);
    if (mine || admin) acts.push('<a data-act="del">删除</a>');
    d.innerHTML = `<div class="rm"><b>${esc(c.name)}</b>${mine ? '<span class="tag">我</span>' : ''}${c.resolved ? '<span class="tag">已处理</span>' : ''}<span title="${new Date(c.ts).toLocaleString()}">${ago(c.ts)}</span><span class="acts">${acts.join('')}</span></div><div class="rt">${esc(c.text)}</div>`;
    d.querySelectorAll('[data-act]').forEach((a) => { a.onclick = () => act(c, a.dataset.act); });
    return d;
  }

  function render() {
    const cur = D.i, s = D.steps[cur];
    const here = comments.filter((c) => pageOf(c) === cur);
    const open_ = comments.filter((c) => !c.resolved);
    ball.querySelector('.bd').textContent = here.length ? String(here.length) : '';
    ball.title = `留言（C）· 本页 ${here.length} 条 · 共 ${comments.length} 条`;
    $('.nall').textContent = open_.length ? `(${open_.length})` : '';
    $('.rpage').textContent = `第 ${cur + 1} / ${D.steps.length} 页`;
    $('.rpoint').textContent = s.point || '';
    $('.rnotes').classList.toggle('on', document.body.classList.contains('notes'));
    P.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (!open()) return;
    list.innerHTML = '';
    if (loadError) list.append(h('div', 'rempty', esc(loadError)));
    if (tab === 'page') {
      here.sort((a, b) => a.ts - b.ts).forEach((c) => list.append(card(c)));
      if (!here.length && !loadError) list.append(h('div', 'rempty', loadedOnce ? '这一页还没有留言。<br>觉得哪里讲得不清楚、可以删、或者有错，直接写在下面。' : '加载中…'));
    } else {
      const byPage = new Map();
      comments.forEach((c) => { const k = pageOf(c); if (!byPage.has(k)) byPage.set(k, []); byPage.get(k).push(c); });
      [...byPage.keys()].sort((a, b) => a - b).forEach((k) => {
        const st = D.steps[k], sec = D.sections[st.sec];
        const g = h('div', 'rgroup', `<b>#${k + 1}</b>${esc(sec.name)} · ${esc((st.point || st.notes[0] || '').slice(0, 28))}…`);
        g.title = '跳到这一页';
        g.onclick = () => { D.go(k, { play: false }); tab = 'page'; render(); };
        list.append(g);
        byPage.get(k).sort((a, b) => a.ts - b.ts).forEach((c) => list.append(card(c)));
      });
      if (!comments.length && !loadError) list.append(h('div', 'rempty', '还没有任何留言。'));
    }
  }

  async function post() {
    const text = ta.value.trim(), name = store.get('talk.review.name');
    err.textContent = '';
    if (!name) { err.textContent = '先填个昵称'; who.querySelector('input')?.focus(); return; }
    if (!text) return;
    postBtn.disabled = true;
    try {
      const s = D.steps[D.i];
      const r = await fetch(API, { method: 'POST', headers: headers(), body: JSON.stringify({ cue: s.a, page: D.i + 1, name, text }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      ta.value = '';
      if (document.body.classList.contains('portrait')) ta.blur(); // drop the keyboard, show the list
      tab = 'page';
      await refresh();
      list.scrollTop = list.scrollHeight;
    } catch (e) {
      err.textContent = '发送失败：' + e.message;
    } finally {
      postBtn.disabled = false;
    }
  }

  async function act(c, what) {
    if (what === 'del' && !confirm('删除这条留言？')) return;
    try {
      const r = what === 'del'
        ? await fetch(`${API}/${encodeURIComponent(c.id)}`, { method: 'DELETE', headers: headers() })
        : await fetch(`${API}/${encodeURIComponent(c.id)}`, { method: 'PATCH', headers: headers(), body: JSON.stringify({ resolved: !c.resolved }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`);
    } catch (e) { alert('操作失败：' + e.message); }
    refresh();
  }

  // ---------- wiring ----------
  // Keys typed into the panel must not page the deck (engine listens on document).
  P.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') document.activeElement.blur(); // back to paging with ← →
    else if (!['INPUT', 'TEXTAREA'].includes(e.target.tagName) && ['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(e.key)) {
      e.target.blur(); document.dispatchEvent(new KeyboardEvent('keydown', { key: e.key }));
    }
  });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); post(); } });
  postBtn.onclick = post;
  // Pressing 发送 must not blur the textarea first: on a phone that collapses the typing layout and
  // moves the button out from under the finger.
  postBtn.addEventListener('mousedown', (e) => e.preventDefault());
  ball.onclick = () => setOpen(!open());
  $('.rclose').onclick = () => setOpen(false);
  $('.rnotes').onclick = () => { D.toggleNotes(); render(); };
  P.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; render(); }; });
  document.addEventListener('deck:step', render);
  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'c' || e.key === 'C') setOpen(!open());
    if (e.key === 'n' || e.key === 'N') setTimeout(render);
  });
  renderWho();
  setOpen(store.get('talk.review.open') !== '0');
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
})();
