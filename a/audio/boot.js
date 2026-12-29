// Start as early as the browser allows. Never queue a denied cue for the Start button.
(() => {
  try {
    if (document.hidden || (document.readyState !== "loading" && !document.querySelector(".shell.loading"))) return;
    const music = JSON.parse(localStorage.getItem("soltan-shahr-sound") || "{}").music;
    if (music === false || music?.muted || music?.level === 0 || !window.AudioContext) return;
    const ctx = new AudioContext();
    let done = false;
    const stop = () => {
      if (done) return;
      done = true;
      window.removeEventListener("soltan-loaded", stop);
      window.removeEventListener("pagehide", stop);
      ctx.close().catch(() => {});
    };
    window.addEventListener("soltan-loaded", stop);
    window.addEventListener("pagehide", stop);
    const timer = setTimeout(stop, 2000);
    if (ctx.state === "suspended") void ctx.resume().catch(stop);
    fetch("/soltan-shahr/a/audio/loading.mp3")
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((data) => {
        if (
          done ||
          ctx.state !== "running" ||
          document.hidden ||
          (document.body && !document.querySelector(".shell.loading"))
        )
          return stop();
        const src = ctx.createBufferSource(),
          gain = ctx.createGain();
        gain.gain.value = (0.5 * Math.min(100, Math.max(0, Number(music?.level ?? 40)))) / 100;
        src.buffer = data;
        src.connect(gain).connect(ctx.destination);
        src.onended = () => {
          clearTimeout(timer);
          stop();
        };
        src.start();
      })
      .catch(stop);
  } catch {}
})();
