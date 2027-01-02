const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
let muted = false;
let audio, purrBuffer;
let purrUntil = 0;

function purr() {
  if (muted) return;
  if (!audio) {
    audio = new AudioContext();
    const rate = audio.sampleRate;
    purrBuffer = audio.createBuffer(1, Math.round(rate * 0.55), rate);
    const data = purrBuffer.getChannelData(0);
    let noise = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      noise = noise * 0.91 + (Math.random() - 0.5) * 0.09;
      const pulse = 0.55 + 0.45 * Math.cos(2 * Math.PI * (26 * t + 0.16 * Math.sin(t * 8)));
      const breath = Math.sin(Math.PI * i / data.length);
      data[i] = breath * pulse * (noise + 0.24 * Math.sin(2 * Math.PI * 104 * t));
    }
  }
  audio.resume();
  const sound = audio.createBufferSource();
  sound.buffer = purrBuffer;
  sound.connect(audio.destination);
  const start = Math.max(audio.currentTime, purrUntil);
  sound.start(start);
  purrUntil = start + purrBuffer.duration;
}

window.reena.muted(value => {
  muted = value;
  if (audio && muted) {
    audio.close();
    audio = null;
    purrUntil = 0;
  }
});
window.reena.frame(frame => drawCat(ctx, frame));
canvas.addEventListener("click", event => {
  purr();
  if (event.detail === 1) window.reena.action("click");
  if (event.detail === 2) window.reena.action("feed");
});
canvas.addEventListener("contextmenu", event => {
  event.preventDefault();
  window.reena.action("menu");
});