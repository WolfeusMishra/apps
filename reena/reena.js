const el = id => document.getElementById(id);
const model = el("model");
const clip = el("clip");
const record = el("record");
const convert = el("convert");
const status = el("status");
const pitch = el("pitch");
const strength = el("strength");
let api, take, recorder, timer;
let busy = false;

function refresh() {
  const files = Array.from(model.files);
  const ext = files.map(file => file.name.split(".").pop().toLowerCase());
  const zip = ext.length === 1 && ext[0] === "zip";
  const valid = zip || (ext.includes("pth") && (ext.length === 1 || (ext.length === 2 && ext.includes("index"))));
  el("modelName").textContent = valid ? files.map(f => f.name).join(" + ") :
    files.length ? "Choose one ZIP or one .pth with an optional .index." : "";
  strength.disabled = busy || !(zip || ext.includes("index"));
  convert.disabled = busy || !api || !valid || !take;
  el("result").hidden = true;
  if (el("converted").src) URL.revokeObjectURL(el("converted").src);
  el("converted").removeAttribute("src");
  el("download").removeAttribute("href");
  if (api && !busy) status.textContent = valid && take ? "Ready to convert." : "Select a model and a recording.";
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
strength.oninput = () => {
  el("strengthValue").textContent = strength.value + "%";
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

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error("Service returned " + response.status);
  return response;
}

async function upload(file) {
  const form = new FormData();
  form.append("files", file);
  const response = await request(api + "/upload", {method:"POST", body:form});
  const [path] = await response.json();
  return {path, orig_name:file.name, meta:{_type:"gradio.FileData"}};
}

convert.onclick = async () => {
  if (!api || busy) return;
  busy = true;
  model.disabled = clip.disabled = record.disabled = pitch.disabled = true;
  refresh();
  status.textContent = "Uploading your model and recording…";
  let result, error;
  try {
    const files = [];
    for (const file of model.files) files.push(await upload(file));
    const audio = await upload(take);
    status.textContent = "Converting voice…";
    const response = await request(api + "/call/convert", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({data:[files, audio, Number(pitch.value), Number(strength.value)/100]})
    });
    const {event_id} = await response.json();
    const events = await request(api + "/call/convert/" + encodeURIComponent(event_id));
    const complete = (await events.text()).match(/event: complete\r?\ndata: (.+)/);
    if (!complete) throw new Error("Conversion failed.");
    const [output] = JSON.parse(complete[1]);
    const wav = await request(api + "/file=" + encodeURIComponent(output.path));
    result = URL.createObjectURL(await wav.blob());
  } catch {
    error = "Conversion failed. Check the model, matching index and recording, then retry.";
  } finally {
    model.disabled = clip.disabled = record.disabled = pitch.disabled = busy = false;
    refresh();
  }
  if (error) status.textContent = error;
  if (result) {
    el("converted").src = el("download").href = result;
    el("result").hidden = false;
    status.textContent = "Conversion complete.";
  }
};

async function connect() {
  const host = document.querySelector('meta[name="reena-host"]').content;
  if (!host) return;
  status.textContent = "Connecting to REENA…";
  try {
    const origin = new URL(host);
    if (origin.protocol !== "https:") throw new Error("HTTPS required.");
    const response = await request(origin.origin + "/config");
    const config = await response.json();
    if (!config.dependencies.some(item => item.api_name === "convert")) throw new Error("Missing converter");
    api = origin.origin + "/gradio_api";
    refresh();
  } catch {
    status.textContent = "The conversion service is unavailable. Reload to reconnect.";
  }
}
connect();