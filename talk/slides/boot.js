/* Boot: build one master timeline that holds the published video's scenes (unchanged, from
   videos/compose-click/anim) followed by the talk's own scenes, then hand it to the engine.

   The video was timed by real narration audio. Live, the presenter speaks instead, so the timing is
   synthesized from the script text with the same structure as tools/timing.py
   (start / voiceStart / voiceEnd / subs / beats), which is all the scenes rely on. */
(async function () {
  const VIDEO = '../../videos/compose-click/';
  const RATE = 5.2;     // chars per second for the video's narration (TTS was ~5.6)

  function splitText(text) {
    const parts = text.match(/[^，。？！：；]+[，。？！：；]*/g) || [text];
    const segs = []; let cur = '';
    for (const p of parts) {
      if (cur && ('。？！'.includes(cur[cur.length - 1]) || cur.length + p.length > 20)) { segs.push(cur); cur = p; }
      else cur += p;
    }
    if (cur) segs.push(cur);
    return segs;
  }

  function synth(video, talk) {
    let t = 0.6;
    const cues = [], chapters = [];
    const add = (cue, speech) => {
      if ('chapter' in cue) {
        if (chapters.length) chapters[chapters.length - 1].end = +t.toFixed(3);
        chapters.push({ id: cue.id, num: cue.chapter, name: cue.name, rail: cue.rail || '', talk: !!cue.talk,
          t0: +t.toFixed(3), body: +(t + (cue.hold ?? 2.4)).toFixed(3) });
        t += cue.hold ?? 2.4;
        return;
      }
      const start = t, v0 = start + 0.15;
      const dur = cue.dur ?? Math.max(1.2, cue.text.length / RATE);
      const v1 = v0 + dur;
      // the talk can hold a video page a little longer than its narration (TALK.extend), for visuals added on top
      const ext = speech ? 0 : ((talk.extend || {})[cue.id] || 0);
      const beats = cue.segments || splitText(cue.text);
      const segs = beats.flatMap(splitText);
      const total = segs.reduce((a, s) => a + s.length, 0) || 1;
      const subs = []; let c0 = 0, acc = 0;
      for (const s of segs) {
        const a = v0 + (dur * acc) / total; acc += s.length;
        const b = v0 + (dur * acc) / total;
        subs.push({ t0: +a.toFixed(3), t1: +(b + (acc === total ? 0.25 : 0)).toFixed(3), text: s, c0, c1: c0 + s.length });
        c0 += s.length;
      }
      const atChar = (i) => {
        const s = subs.find((s) => s.c0 <= i && i < s.c1) || subs[subs.length - 1];
        return +(s.t0 + ((i - s.c0) / Math.max(1, s.c1 - s.c0)) * (s.t1 - s.t0)).toFixed(3);
      };
      let off = 0;
      const beatTimes = beats.map((b) => { const r = { t0: atChar(off), t1: atChar(off + b.length) }; off += b.length; return r; });
      cues.push({ id: cue.id, text: cue.text, notes: cue.notes || cue.text, talk: !!speech,
        start: +start.toFixed(3), voiceStart: +v0.toFixed(3), voiceEnd: +(v1 + ext).toFixed(3),
        subs, beats: beatTimes, anchors: cue.anchors || {} });
      t = v1 + ext + 0.12 + (cue.gap ?? 0.4);
    };
    video.cues.forEach((c) => add(c, false));
    t += 2;
    const videoEnd = t;
    talk.cues.forEach((c) => add(c, true));
    const duration = +(t + 2).toFixed(3);
    chapters[chapters.length - 1].end = duration;
    return { duration, videoEnd, cues, chapters, language: 'zh-CN' };
  }

  const load = (src) => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error('failed to load ' + src));
    document.body.appendChild(s);
  });

  const video = await (await fetch(VIDEO + 'locales/zh-CN/script.json')).json();
  window.TIMING = synth(video, window.TALK);

  await load(VIDEO + 'anim/components.js');
  for (const s of ['intro', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09', 'ch10', 'ch11', 'ch12']) {
    await load(VIDEO + `anim/scenes/${s}.js`);
  }
  await load('kit.js');
  for (const s of window.TALK.scenes) await load(`scenes/${s}.js`);
  await load('engine.js');
  await load('presence.js');
  // ?review: comment panel for reviewers (needs the comment server, see talk/slides/server/README.md)
  if (new URLSearchParams(location.search).has('review')) await load('review.js');
})().catch((e) => {
  document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;left:20px;top:20px;color:#e11d48;font:16px monospace;z-index:99">${e.stack || e}\n\n请从仓库根目录启动静态服务器：cd talk/slides && npm start</pre>`);
  throw e;
});
