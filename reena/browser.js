const el = id => document.getElementById(id);
const model = el("model");
const clip = el("clip");
const record = el("record");
const convert = el("convert");
const status = el("status");
const pitch = el("pitch");
let take, recorder, timer;
let busy = false;

function refresh() {
  const files = Array.from(model.files);
  const ext = files.map(file => file.name.split(".").pop().toLowerCase());
  const valid = files.length === 1 && ["zip", "pth", "onnx"].includes(ext[0]);
  el("modelName").textContent = valid ? files.map(f => f.name).join(" + ") :
    files.length ? "Choose one RVC v2 .pth, .onnx or ZIP." : "";
  convert.disabled = busy || !valid || !take;
  el("result").hidden = true;
  if (el("converted").src) URL.revokeObjectURL(el("converted").src);
  el("converted").removeAttribute("src");
  el("download").removeAttribute("href");
  if (!busy) status.textContent = valid && take ? "Ready to convert." : "Choose an RVC v2 model and a recording.";
}

function setTake(file) {
  const preview = el("preview");
  if (preview.src) URL.revokeObjectURL(preview.src);
  take = file;
  preview.hidden = !file;
  if (file) preview.src = URL.createObjectURL(file);
  else preview.removeAttribute("src");
  el("takeName").textContent = file?.name || "";
  refresh();
}
model.onchange = refresh;
clip.onchange = () => setTake(clip.files[0]);
pitch.oninput = () => {
  el("pitchValue").textContent = pitch.value + (Math.abs(Number(pitch.value)) === 1 ? " semitone" : " semitones");
  refresh();
};
el("preview").onerror = () => {
  if (take) el("takeName").textContent = "This browser cannot preview the recording. Try WAV or MP3.";
};

record.onclick = async () => {
  if (recorder?.state === "recording") {
    recorder.stop();
    return;
  }
  record.disabled = busy = true;
  refresh();
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio:true});
    recorder = new MediaRecorder(stream);
    const chunks = [];
    const start = Date.now();
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      clearInterval(timer);
      stream.getTracks().forEach(track => track.stop());
      record.textContent = "Record voice";
      record.setAttribute("aria-pressed", "false");
      clip.disabled = record.disabled = busy = false;
      if (chunks.length) {
        const extension = recorder.mimeType.includes("mp4") ? "m4a" : recorder.mimeType.includes("ogg") ? "ogg" : "webm";
        clip.value = "";
        setTake(new File(chunks, "Recording." + extension, {type:recorder.mimeType}));
      } else {
        refresh();
        el("takeName").textContent = "No audio captured. Try again.";
      }
    };
    recorder.start();
    clip.disabled = busy = true;
    refresh();
    record.textContent = "Stop recording";
    record.setAttribute("aria-pressed", "true");
    record.disabled = false;
    timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      el("takeName").textContent = "Recording · " + elapsed + " s";
      if (elapsed >= 60 && recorder.state === "recording") recorder.stop();
    }, 250);
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    record.disabled = busy = false;
    refresh();
    el("takeName").textContent = "Microphone unavailable. Allow microphone access or upload a recording.";
  }
};

const RVC = "https://cdn.jsdelivr.net/npm/rvc-web-runtime@1.0.5/dist/index.js";
const models = "https://huggingface.co/NaruseMioShirakana/MoeSS-SUBModel/resolve/main/";
let sharedModels;

async function getVoice(file) {
  if (!file.name.toLowerCase().endsWith(".zip")) return file;
  const {unzip} = await import("https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const entries = await new Promise((resolve, reject) => {
    unzip(bytes, {filter: entry => {
      const name = entry.name.split("/").pop();
      return !entry.name.includes("__MACOSX/") && !name.startsWith(".") &&
        /\.(pth|onnx)$/i.test(name) && entry.originalSize <= 512 * 1024 * 1024;
    }}, (error, result) => error ? reject(error) : resolve(result));
  });
  const names = Object.keys(entries);
  if (names.length !== 1) throw new Error("Choose a ZIP containing one RVC v2 .pth or .onnx file, or select the model directly.");
  return new File([entries[names[0]]], names[0].split("/").pop());
}

async function getSharedModel(name, label) {
  const response = await fetch(models + name);
  if (!response.ok || !response.body) throw new Error("Could not download " + label + ". Check your connection and retry.");
  const total = Number(response.headers.get("content-length"));
  const reader = response.body.getReader();
  const parts = [];
  let size = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.byteLength;
    status.textContent = "Downloading " + label + " · " + Math.round(size / 1e6) + " MB" +
      (total ? " of " + Math.round(total / 1e6) + " MB" : "");
  }
  return new File(parts, name);
}

async function prepareModels() {
  const contentVec = await getSharedModel("vec-768-layer-12.onnx", "speech features");
  const rmvpe = await getSharedModel("RMVPE.onnx", "pitch model");
  return {contentVec, rmvpe};
}

convert.onclick = async () => {
  if (busy || !take || !model.files.length) return;
  busy = true;
  model.disabled = clip.disabled = record.disabled = pitch.disabled = true;
  refresh();
  status.textContent = "Preparing the voice model and recording…";
  let output, failure;
  try {
    const engine = await import(RVC);
    if (!engine.isWorkerSupported()) throw new Error("This browser does not support Web Workers. Try a recent desktop browser.");
    const voice = await getVoice(model.files[0]);
    const sampleRate = 16000;
    const decoder = new OfflineAudioContext(1, 1, sampleRate);
    const pcm = await decoder.decodeAudioData(await take.arrayBuffer());
    const audio = new Float32Array(pcm.length);
    for (let channel = 0; channel < pcm.numberOfChannels; channel++) {
      const data = pcm.getChannelData(channel);
      for (let i = 0; i < pcm.length; i++) audio[i] += data[i] / pcm.numberOfChannels;
    }
    if (audio.length < sampleRate) throw new Error("Use at least one second of speech.");
    if (audio.length > 60 * sampleRate) throw new Error("Choose a recording of 60 seconds or less.");
    sharedModels ??= prepareModels().catch(error => {
      sharedModels = undefined;
      throw error;
    });
    const files = {...await sharedModels, model:voice};
    status.textContent = "Converting speech in your browser…";
    const result = await engine.runPipelineInWorker(engine.createRVC(), files, audio, sampleRate, {
      onEvent(event) {
        if (event.type === "chunk") status.textContent = "Processing segment " + event.current + " of " + event.total;
      }
    }, {pitchShift:Number(pitch.value), timeout:600000});
    if (!result.outputWav?.size) throw new Error(result.errorMessage || "The model did not produce audio.");
    output = URL.createObjectURL(result.outputWav);
  } catch (error) {
    failure = error.message || "Conversion failed. Check the RVC v2 model and recording.";
  } finally {
    model.disabled = clip.disabled = record.disabled = pitch.disabled = busy = false;
    refresh();
  }
  if (failure) status.textContent = failure;
  if (output) {
    el("converted").src = el("download").href = output;
    el("result").hidden = false;
    status.textContent = "Conversion complete. Download the WAV before refreshing.";
  }
};

window.addEventListener("pagehide", () => {
  recorder?.stream.getTracks().forEach(track => track.stop());
  for (const item of [el("preview"), el("converted")]) if (item.src) URL.revokeObjectURL(item.src);
});
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
model.value = clip.value = "";
refresh();