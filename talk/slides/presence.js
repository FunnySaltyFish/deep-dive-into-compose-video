/* Presence pill & visit history popup, loaded by boot.js.
   Shows a compact "N 人在看" pill at the bottom; clicking it opens a popup with:
   1) Currently watching viewers (name/visitor id, device, current page, online time)
   2) Historical visit log + summary counts (online / total visits / unique visitors)
   Degrades silently (stays hidden) if the backend server is not running. */
(function () {
  const D = window.DECK;
  if (!D || document.body.classList.contains('presenter')) return;

  const base = location.href.split('#')[0];
  const PRESENCE_API = new URL('api/presence', base).href;
  const LEAVE_API = new URL('api/presence/leave', base).href;
  const VISITS_API = new URL('api/visits', base).href;
  const mode = new URLSearchParams(location.search).has('review') ? 'review' : 'view';

  const ls = {
    get: (k) => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
  };
  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k) || ''; } catch (_) { return ''; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (_) { /* private mode */ } },
  };

  const randId = () => (crypto.randomUUID && crypto.randomUUID()) || (Math.random().toString(36).slice(2) + Date.now().toString(36));
  if (!ls.get('talk.review.client')) ls.set('talk.review.client', randId());
  if (!ss.get('talk.visit.sid')) ss.set('talk.visit.sid', randId());
  const client = ls.get('talk.review.client');
  const sid = ss.get('talk.visit.sid');
  const headers = () => ({ 'Content-Type': 'application/json', 'X-Review-Client': client });

  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICON = {
    mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    tablet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  };

  const fmtDur = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s < 10 ? '刚进来' : `${s} 秒`;
    const m = Math.floor(s / 60), r = s % 60;
    if (m < 60) return r ? `${m} 分 ${r} 秒` : `${m} 分钟`;
    const h = Math.floor(m / 60), rm = m % 60;
    return rm ? `${h} 小时 ${rm} 分` : `${h} 小时`;
  };
  const fmtTime = (ts) => {
    const d = new Date(ts), now = new Date();
    const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (d.toDateString() === now.toDateString()) return `今天 ${hm}`;
    return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
  };

  // ---------- DOM ----------
  const pill = document.createElement('button');
  pill.id = 'presence-pill';
  pill.type = 'button';
  pill.title = '查看当前在线观众与历史访问记录';
  pill.innerHTML = '<span class="pdot"></span><span class="pcnt"></span>';

  const pop = document.createElement('div');
  pop.id = 'presence-pop';
  pop.innerHTML = `
    <div class="pp-head">
      <div class="pp-tabs">
        <button type="button" class="pp-tab on" data-tab="online">正在观看 <span class="pp-n-on"></span></button>
        <button type="button" class="pp-tab" data-tab="history">历史访问 <span class="pp-n-his"></span></button>
      </div>
      <div class="pp-acts">
        <button type="button" class="pp-icon pp-ref" title="刷新">↻</button>
        <button type="button" class="pp-icon pp-close" title="关闭（Esc）">×</button>
      </div>
    </div>
    <div class="pp-stats"></div>
    <div class="pp-body"></div>`;

  document.body.append(pill, pop);
  const $ = (s) => pop.querySelector(s);
  const bodyEl = $('.pp-body'), statsEl = $('.pp-stats');

  // ---------- state ----------
  let online = [], visits = [], stats = { onlineCount: 0, totalVisits: 0, uniqueVisitors: 0 };
  let tab = 'online', isOpen = false, ready = false, visitsLoaded = false, loadingVisits = false;

  function renderPill() {
    pill.classList.toggle('ready', ready);
    pill.querySelector('.pcnt').textContent = `${stats.onlineCount} 人在看`;
  }

  function renderPop() {
    if (!isOpen) return;
    $('.pp-n-on').textContent = `(${online.length})`;
    $('.pp-n-his').textContent = stats.totalVisits ? `(${stats.totalVisits})` : '';
    pop.querySelectorAll('.pp-tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    statsEl.innerHTML = `
      <span><b>${stats.onlineCount}</b> 在线</span>
      <i>·</i>
      <span>累计 <b>${stats.totalVisits}</b> 次访问</span>
      <i>·</i>
      <span><b>${stats.uniqueVisitors}</b> 位访客</span>`;

    if (tab === 'online') {
      if (!online.length) {
        bodyEl.innerHTML = '<div class="pp-empty">当前没有在线观众</div>';
        return;
      }
      bodyEl.innerHTML = online.map((o) => `
        <div class="pp-row">
          <span class="pp-dev-ic">${ICON[o.kind] || ICON.desktop}</span>
          <div class="pp-main">
            <div class="pp-name">
              <span class="pp-dot on"></span>
              <b>${esc(o.label)}</b>
              ${o.me ? '<span class="pp-tag me">我</span>' : ''}
              ${o.mode === 'review' ? '<span class="pp-tag rev">评审</span>' : ''}
            </div>
            <div class="pp-meta">${esc(o.device)} · ${esc(o.ip)} · 已看 ${fmtDur(Date.now() - o.firstSeen)}</div>
          </div>
          <button type="button" class="pp-pg" data-page="${o.page}" title="跳到第 ${o.page} 页">P${o.page}</button>
        </div>`).join('');
    } else {
      if (loadingVisits && !visitsLoaded) {
        bodyEl.innerHTML = '<div class="pp-empty">加载历史记录中…</div>';
        return;
      }
      if (!visits.length) {
        bodyEl.innerHTML = '<div class="pp-empty">暂无历史访问记录</div>';
        return;
      }
      bodyEl.innerHTML = visits.map((v) => {
        const pgTxt = v.maxPage > v.lastPage ? `P${v.lastPage} / 最高 P${v.maxPage}` : `P${v.lastPage}`;
        return `
        <div class="pp-row${v.online ? ' is-on' : ''}">
          <span class="pp-dev-ic">${ICON[v.kind] || ICON.desktop}</span>
          <div class="pp-main">
            <div class="pp-name">
              <span class="pp-dot${v.online ? ' on' : ''}"></span>
              <b>${esc(v.label)}</b>
              ${v.me ? '<span class="pp-tag me">我</span>' : ''}
              ${v.mode === 'review' ? '<span class="pp-tag rev">评审</span>' : ''}
              <span class="pp-tm" title="${new Date(v.startTs).toLocaleString()}">${fmtTime(v.lastTs)}</span>
            </div>
            <div class="pp-meta">${esc(v.device)} · ${esc(v.ip)} · 停留 ${fmtDur(v.lastTs - v.startTs)}</div>
          </div>
          <button type="button" class="pp-pg" data-page="${v.lastPage}" title="跳到第 ${v.lastPage} 页">${pgTxt}</button>
        </div>`;
      }).join('');
    }
    bodyEl.querySelectorAll('.pp-pg').forEach((b) => {
      b.onclick = () => {
        const p = parseInt(b.dataset.page, 10);
        if (p >= 1 && p <= D.steps.length) D.go(p - 1, { play: false });
      };
    });
  }

  function setOpen(on) {
    isOpen = on;
    pop.classList.toggle('open', on);
    pill.classList.toggle('open', on);
    if (on) {
      renderPop();
      if (tab === 'history') fetchVisits();
      else heartbeat();
    }
  }

  // ---------- network ----------
  let lastBeat = 0, beatTimer = null;
  async function heartbeat() {
    if (beatTimer) { clearTimeout(beatTimer); beatTimer = null; }
    lastBeat = Date.now();
    const s = D.steps[D.i] || { a: '' };
    const name = ls.get('talk.review.name');
    try {
      const r = await fetch(PRESENCE_API, {
        method: 'POST',
        headers: headers(),
        cache: 'no-store',
        body: JSON.stringify({ sid, page: D.i + 1, cue: s.a, name, mode }),
      });
      if (!r.ok) return;
      const j = await r.json();
      online = j.online || [];
      stats = j.stats || stats;
      ready = true;
      renderPill();
      renderPop();
    } catch (_) {
      // Static-only server or offline: stay silent
    }
  }

  function scheduleBeat() {
    const gap = Date.now() - lastBeat;
    if (gap >= 1200) heartbeat();
    else if (!beatTimer) beatTimer = setTimeout(heartbeat, 1200 - gap);
  }

  async function fetchVisits() {
    loadingVisits = true;
    renderPop();
    try {
      const r = await fetch(VISITS_API + '?limit=120', { headers: headers(), cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      online = j.online || online;
      stats = j.stats || stats;
      visits = j.visits || [];
      visitsLoaded = true;
      ready = true;
      renderPill();
    } catch (_) {
      // ignore
    } finally {
      loadingVisits = false;
      renderPop();
    }
  }

  // ---------- events ----------
  pill.onclick = (e) => { e.stopPropagation(); setOpen(!isOpen); };
  pop.onclick = (e) => e.stopPropagation();
  $('.pp-close').onclick = () => setOpen(false);
  $('.pp-ref').onclick = () => (tab === 'history' ? fetchVisits() : heartbeat());
  pop.querySelectorAll('.pp-tab').forEach((b) => {
    b.onclick = () => {
      tab = b.dataset.tab;
      if (tab === 'history') fetchVisits();
      renderPop();
    };
  });
  document.addEventListener('click', () => { if (isOpen) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
  }, true);

  document.addEventListener('deck:step', scheduleBeat);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) heartbeat(); });
  window.addEventListener('pagehide', () => {
    try {
      navigator.sendBeacon(LEAVE_API, new Blob([JSON.stringify({ sid })], { type: 'application/json' }));
    } catch (_) { /* ignore */ }
  });

  heartbeat();
  setInterval(() => {
    if (document.hidden) return;
    if (isOpen && tab === 'history') fetchVisits();
    else heartbeat();
  }, 15000);
})();
