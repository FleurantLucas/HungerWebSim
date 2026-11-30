/**
 * "The Fallen": the night-sky recap shown on the host screen at the end of each day.
 *
 *   FallenRecap.play({ title: 'Day 2', fallen: [{ name, district }], sound: true, onDone })
 *
 * Music: if public/audio/fallen.mp3 exists, it is played (bring your own file).
 * Otherwise a short original anthem is synthesized with the Web Audio API.
 * Each fallen tribute gets a cannon boom. FallenRecap.playCannon() fires one on its own.
 */
const FallenRecap = (() => {
  const TIMING = { intro: 3500, perTribute: 4500, outro: 3000, fadeOut: 1200 };
  const MUSIC_FILE = 'audio/fallen.mp3';

  // Find out once whether a custom music file is there.
  let hasMusicFile = false;
  fetch(MUSIC_FILE, { method: 'HEAD' }).then((res) => { hasMusicFile = res.ok; }).catch(() => {});

  // Browsers only allow sound after the user has interacted with the page, so the
  // audio context is created on the host's first click or key press.
  let audioCtx = null;
  function getAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx && AudioContextClass) audioCtx = new AudioContextClass();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  ['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, getAudioContext, { once: true }));

  // --- Synthesized anthem (original) ---------------------------------------------
  // A slow 8-bar chorale in D minor at 60 bpm (1 beat = 1 second).
  // Melody: [MIDI note, beats]. Chords: one per bar, [root, third, fifth] as MIDI notes.
  const MELODY = [
    [62, 2], [65, 1], [69, 1],   [67, 2], [65, 1], [64, 1],
    [65, 2], [62, 1], [60, 1],   [62, 4],
    [69, 2], [72, 1], [69, 1],   [70, 2], [69, 1], [67, 1],
    [69, 1], [67, 1], [65, 1], [64, 1],   [62, 4],
  ];
  const CHORDS = [
    [50, 53, 57], [48, 52, 55], [46, 50, 53], [50, 53, 57], // Dm  C  Bb Dm
    [53, 57, 60], [43, 46, 50], [48, 52, 55], [50, 53, 57], // F   Gm C  Dm
  ];
  const BEAT = 1; // seconds
  const LOOP_LENGTH = 32 * BEAT;
  const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // Play one note: oscillator(s) -> lowpass -> envelope -> output.
  function note(ctx, out, { midi, start, length, type, gain, attack, cutoff, detune = 0 }) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + attack);
    env.gain.setValueAtTime(gain, start + Math.max(attack, length - 0.3));
    env.gain.linearRampToValueAtTime(0, start + length + 0.4);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.connect(env).connect(out);
    for (const cents of detune ? [-detune, detune] : [0]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq(midi);
      osc.detune.value = cents;
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + length + 0.5);
    }
  }

  function scheduleAnthemLoop(ctx, out, start) {
    let t = start;
    for (const [midi, beats] of MELODY) { // horn-like melody
      note(ctx, out, { midi, start: t, length: beats * BEAT, type: 'sawtooth', gain: 0.09, attack: 0.12, cutoff: 1400, detune: 6 });
      t += beats * BEAT;
    }
    CHORDS.forEach((chord, bar) => { // soft pad + bass
      const barStart = start + bar * 4 * BEAT;
      for (const midi of chord) note(ctx, out, { midi, start: barStart, length: 4 * BEAT, type: 'triangle', gain: 0.05, attack: 0.8, cutoff: 900 });
      note(ctx, out, { midi: chord[0] - 12, start: barStart, length: 4 * BEAT, type: 'sine', gain: 0.12, attack: 0.3, cutoff: 400 });
    });
  }

  function startSynthAnthem(ctx) {
    const master = ctx.createGain();
    master.gain.value = 0.8;
    // A little echo for a "big open sky" feel.
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.35;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    master.connect(ctx.destination);
    master.connect(delay).connect(feedback).connect(delay);
    delay.connect(ctx.destination);

    let nextLoop = ctx.currentTime + 0.1;
    scheduleAnthemLoop(ctx, master, nextLoop);
    nextLoop += LOOP_LENGTH;
    // Queue the next loop shortly before the current one ends.
    const timer = setInterval(() => {
      if (nextLoop - ctx.currentTime < 2) {
        scheduleAnthemLoop(ctx, master, nextLoop);
        nextLoop += LOOP_LENGTH;
      }
    }, 500);

    return {
      stop(fadeSeconds) {
        clearInterval(timer);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeSeconds);
        feedback.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeSeconds);
        setTimeout(() => { master.disconnect(); delay.disconnect(); }, fadeSeconds * 1000 + 3000);
      },
    };
  }

  function startMusicFile() {
    const audio = new Audio(MUSIC_FILE);
    audio.loop = true;
    audio.volume = 0.8;
    audio.play().catch(() => {});
    return {
      stop(fadeSeconds) {
        const steps = 20;
        let step = 0;
        const timer = setInterval(() => {
          audio.volume = Math.max(0, 0.8 * (1 - ++step / steps));
          if (step >= steps) { clearInterval(timer); audio.pause(); }
        }, (fadeSeconds * 1000) / steps);
      },
    };
  }

  // A cannon: a low falling thump plus a burst of filtered noise.
  function cannon(ctx) {
    const t = ctx.currentTime;
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.frequency.setValueAtTime(110, t);
    thump.frequency.exponentialRampToValueAtTime(28, t + 0.9);
    thumpGain.gain.setValueAtTime(0.9, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    thump.connect(thumpGain).connect(ctx.destination);
    thump.start(t);
    thump.stop(t + 1.7);

    const length = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 350;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 1.2;
    noise.connect(lowpass).connect(noiseGain).connect(ctx.destination);
    noise.start(t);
  }

  // --- Visuals -------------------------------------------------------------------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function starField() {
    const stars = el('div', 'fallen-stars');
    for (let i = 0; i < 140; i++) {
      const star = el('span');
      star.style.left = Math.random() * 100 + '%';
      star.style.top = Math.random() * 100 + '%';
      star.style.animationDelay = (Math.random() * 4).toFixed(2) + 's';
      star.style.opacity = (0.3 + Math.random() * 0.7).toFixed(2);
      if (Math.random() < 0.15) star.className = 'big';
      stars.append(star);
    }
    return stars;
  }

  // Portrait placeholder: initials on a colored circle (the color comes from the name).
  function portrait(name) {
    const initials = name.split(' ').filter(Boolean).map((word) => Array.from(word)[0]).join('').slice(0, 2).toUpperCase();
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) % 360;
    const circle = el('div', 'fallen-portrait', initials);
    circle.style.setProperty('--hue', hash);
    return circle;
  }

  // Show `node` in the middle of the sky for `ms` milliseconds (fade in, hold, fade out).
  function showOnStage(stage, node, ms) {
    node.style.animationDuration = ms + 'ms';
    stage.replaceChildren(node);
  }

  // --- The sequence --------------------------------------------------------------
  function play({ title, fallen, sound = true, onDone }) {
    const overlay = el('div', 'fallen-overlay');
    const stage = el('div', 'fallen-stage');
    // Texts follow the page's language (public/i18n.js), with English if it isn't loaded.
    const tr = (key, english) => (window.I18n ? I18n.t(key) : english);
    const skip = el('button', 'fallen-skip secondary small', tr('fallen.skip', 'Skip ⏭'));
    overlay.append(starField(), stage, skip);
    document.body.append(overlay);

    const ctx = sound ? getAudioContext() : null;
    const music = !sound ? null : hasMusicFile ? startMusicFile() : ctx ? startSynthAnthem(ctx) : null;

    // Build the list of steps: intro, one per tribute, outro.
    const steps = [];
    const intro = el('div', 'fallen-card');
    intro.append(el('p', 'fallen-subtitle', title), el('h1', 'fallen-heading', tr('fallen.heading', 'The Fallen')));
    steps.push({ node: intro, ms: TIMING.intro });
    for (const tribute of fallen) {
      const card = el('div', 'fallen-card');
      card.append(portrait(tribute.name), el('div', 'fallen-name', tribute.name), el('div', 'fallen-district', tribute.district));
      steps.push({ node: card, ms: TIMING.perTribute, boom: true });
    }
    const outro = el('div', 'fallen-card');
    outro.append(el('p', 'fallen-subtitle', fallen.length ? tr('fallen.remember', 'Remember them.') : tr('fallen.none', 'No tributes fell today.')));
    steps.push({ node: outro, ms: TIMING.outro });

    let timer = null;
    let finished = false;
    function finish(fadeMs) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      if (music) music.stop(fadeMs / 1000);
      overlay.classList.add('closing');
      overlay.style.transitionDuration = fadeMs + 'ms';
      setTimeout(() => { overlay.remove(); if (onDone) onDone(); }, fadeMs);
    }
    function onKey(e) { if (e.key === 'Escape') finish(300); }
    document.addEventListener('keydown', onKey);
    skip.onclick = () => finish(300);

    let index = 0;
    function next() {
      if (index >= steps.length) return finish(TIMING.fadeOut);
      const step = steps[index++];
      showOnStage(stage, step.node, step.ms);
      if (step.boom && ctx) cannon(ctx);
      timer = setTimeout(next, step.ms);
    }
    requestAnimationFrame(() => overlay.classList.add('open'));
    timer = setTimeout(next, 600);
  }

  // A single cannon shot, e.g. when a deadly event is revealed on the host screen.
  function playCannon() {
    const ctx = getAudioContext();
    if (ctx) cannon(ctx);
  }

  return { play, playCannon };
})();
