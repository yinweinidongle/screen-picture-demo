/* SPDX-License-Identifier: MIT */
// A short dry plucked motif, rendered locally. No audio requests or microphone.
function motif(ctx) {
  const rate = 32000,
    n = rate * 12,
    buffer = ctx.createBuffer(1, n, rate);
  const data = buffer.getChannelData(0);
  const notes = [
    57, 64, 69, 71, 76, 71, 69, 64, 53, 60, 65, 69, 72, 69, 65, 60, 55, 62, 67, 71, 74, 71, 67, 62,
    52, 59, 64, 67, 71, 67, 64, 59,
  ];
  function note(midi, start, gain) {
    const w = Math.PI * 2 * 440 * Math.pow(2, (midi - 69) / 12);
    for (let k = 0; k < rate * 2.74; k++) {
      const t = k / rate,
        a = w * t;
      const env = Math.min(1, t * 98) * Math.exp(-t * (midi < 55 ? 1.9 : 3.1)) * gain;
      data[(k + start) % n] +=
        env *
        (Math.sin(a) +
          0.36 * Math.sin(2.001 * a) +
          0.14 * Math.sin(3.006 * a) +
          0.068 * Math.sin(4.06 * a));
    }
  }
  notes.forEach((m, i) => {
    const p = i * 12000;
    note(m, p, 0.203);
    if (i % 8 === 0) {
      note(m - 12, p, 0.118);
      note(m - 5, p, 0.064);
    }
  });
  return buffer;
}
export function player() {
  let ctx, main, input, dry, taps, feedback, analyser, clip, demo, speaker, media, url;
  let job = 0,
    section = '',
    srcName = '';
  const bins = new Uint8Array(1024);
  function prepare() {
    if (ctx) return;
    ctx = new AudioContext();
    input = ctx.createGain();
    main = ctx.createGain();
    main.gain.value = 0;
    dry = ctx.createDelay(0.3);
    input.connect(dry).connect(main);
    taps = Array.from({ length: 5 }, () => {
      const delay = ctx.createDelay(0.5),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner();
      input.connect(delay).connect(gain).connect(pan).connect(main);
      return { delay, gain, pan };
    });
    feedback = [0.047, 0.059, 0.061, 0.079].map((time, i) => {
      const echo = ctx.createDelay(0.16),
        damp = ctx.createBiquadFilter(),
        reg = ctx.createGain(),
        tail = ctx.createGain();
      damp.type = 'lowpass';
      damp.frequency.value = 2650;
      echo.delayTime.value = time;
      reg.gain.value = 0;
      tail.gain.value = 0.086;
      taps[i].pan.connect(echo).connect(damp).connect(reg).connect(echo);
      damp.connect(tail).connect(main);
      return { reg, time };
    });
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.84;
    main.connect(ctx.createDynamicsCompressor()).connect(analyser).connect(ctx.destination);
    demo = motif(ctx);
  }
  function stopSources() {
    if (clip) {
      clip.stop();
      clip.disconnect();
      clip = null;
    }
    if (media) {
      media.pause();
      media.removeAttribute('src');
      media.load();
      media = null;
    }
    if (speaker) {
      speaker.disconnect();
      speaker = null;
    }
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  function patch(s, m) {
    if (!ctx) return;
    const v = m.length;
    const set = (param, x) => param.setTargetAtTime(x, ctx.currentTime, 0.035);
    const key = [s.row, s.column, s.finish, s.wet, s.volume, s.sound].join(':');
    if (key === section) return;
    section = key;
    set(dry.delayTime, m.delay);
    taps.forEach(({ delay, gain, pan }, i) => {
      const ray = m.rays[i];
      set(delay.delayTime, ray.delay);
      set(gain.gain, (s.wet * 0.009 * Math.sqrt(1 - m.absorption) * v) / ray.dist);
      set(pan.pan, ray.pan);
    });
    feedback.forEach(({ reg, time }) =>
      set(reg.gain, Math.min(0.91, Math.pow(0.001, time / m.tail))),
    );
    set(main.gain, s.sound ? 0.0042 * s.volume * (1.24 - 0.47 * Math.min(1, v / 22)) : 0);
  }
  async function play(s, ui, file) {
    const id = ++job;
    try {
      prepare();
      if (s.sound && !file) {
        s.sound = false;
        media?.pause();
        await ctx.suspend();
        return;
      }
      await ctx.resume();
      if (id !== job) return;
      if (file && file !== 'demo') {
        stopSources();
        url = URL.createObjectURL(file);
        media = new Audio();
        media.src = url;
        media.loop = true;
        speaker = ctx.createMediaElementSource(media);
        speaker.connect(input);
        await media.play();
        srcName = file.name;
      } else if (media && file !== 'demo') await media.play();
      else if (!clip || file === 'demo') {
        stopSources();
        clip = ctx.createBufferSource();
        clip.buffer = demo;
        clip.loop = true;
        clip.connect(input);
        clip.start();
        srcName = '穹顶 · 练习曲';
      }
      if (id !== job) return;
      s.track = srcName;
      s.status = '';
      s.sound = true;
      s.paused = false;
      section = '';
      ui.refresh();
    } catch {
      if (id !== job) return;
      s.status = '无法播放，可换本地音频或试听练习曲';
      s.sound = false;
      stopSources();
    } finally {
      ui.refresh();
    }
  }
  function dispose() {
    job++;
    stopSources();
    ctx?.close().catch(() => {});
  }
  return {
    play,
    patch,
    dispose,
    read() {
      if (!analyser) return;
      analyser.getByteFrequencyData(bins);
      return bins;
    },
  };
}
