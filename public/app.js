"use strict";

const $ = id => document.getElementById(id);
const controls = $("detector"), picker = $("photo"), preview = $("result");
let models = [], photo = null, busy = false, imageTicket = 0;
let cameraActive = false, cameraStream = null;
let currentSourceType = "upload";
let latestCameraDetection = null, cameraSaveButton = null;

function lock() {
  controls.disabled = busy || !models.length;
  $("camera-start").disabled = busy || !models.length;
  $("camera-stop").disabled = !cameraActive;
  picker.disabled = $("confidence").disabled = busy;
  $("detect").disabled = busy || !models.length || !photo;
  $("samples").querySelectorAll("button").forEach(button => button.disabled = busy);
  if (cameraSaveButton) cameraSaveButton.disabled = !latestCameraDetection;
}

const palette = ["#ffb323","#35dca1","#6cc5ff","#e98cff","#ff8e79"];
function color(label) {
  const example = {airplane:0, umbrella:1, fire_extinguisher:2};
  const n = example[label] ?? Array.from(label).reduce((sum,c) => sum + c.codePointAt(0), 0) % palette.length;
  return palette[n];
}
function renderClassCounts(boxes, completed) {
  const panel = $("class-counts");
  panel.hidden = !completed;
  const counts = new Map();
  for (const box of boxes) {
    const label = String(box.label).trim().toLowerCase().replace(/\s+/g, "_");
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  for (const label of ["airplane", "umbrella", "fire_extinguisher"]) {
    $("class-count-" + label).textContent = counts.get(label) || 0;
  }
}
function display(boxes, completed = false) {
  renderClassCounts(boxes, completed);
  $("list").replaceChildren();
  $("count").textContent = boxes.length + (boxes.length === 1 ? " object" : " objects");
  if (!photo) return;
  const ratio = Math.min(1, 1600 / Math.max((photo.naturalWidth || photo.width), (photo.naturalHeight || photo.height)));
  preview.width = Math.max(1, Math.round((photo.naturalWidth || photo.width) * ratio));
  preview.height = Math.max(1, Math.round((photo.naturalHeight || photo.height) * ratio));
  const ctx = preview.getContext("2d");
  ctx.drawImage(photo, 0, 0, preview.width, preview.height);
  const sx = preview.width / (photo.naturalWidth || photo.width), sy = preview.height / (photo.naturalHeight || photo.height);
  const font = Math.max(15, Math.round(Math.max(preview.width, preview.height) / 35));
  ctx.font = "bold " + font + "px sans-serif"; ctx.lineWidth = Math.max(3, font / 5);
  for (const box of boxes) {
    const ink = color(box.label);
    const percent = Math.round(box.score * 100) + "%";
    const text = box.label.replaceAll("_", " ") + " " + percent;
    const x = box.left * sx, y = box.top * sy;
    ctx.strokeStyle = ink;
    ctx.strokeRect(x, y, (box.right - box.left) * sx, (box.bottom - box.top) * sy);
    const textWidth = ctx.measureText(text).width + 10;
    const tx = Math.max(0, Math.min(x, preview.width - textWidth));
    const ty = Math.max(0, y - font - 7);
    ctx.fillStyle = ink; ctx.fillRect(tx, ty, textWidth, font + 6);
    ctx.fillStyle = "#132c25"; ctx.fillText(text, tx + 5, ty + font);
    const li = document.createElement("li"), dot = document.createElement("span");
    dot.className = "dot"; dot.style.backgroundColor = ink;
    li.append(dot, document.createTextNode(box.label.replaceAll("_", " ")));
    if (models.length > 1) {
      const from = document.createElement("span"); from.className = "model-name"; from.textContent = box.model; li.append(from);
    }
    const score = document.createElement("strong"); score.textContent = percent; li.append(score);
    $("list").append(li);
  }
}
function clearCameraSnapshot() {
  latestCameraDetection = null;
  if (cameraSaveButton) {
    cameraSaveButton.disabled = true;
    cameraSaveButton.textContent = "Save Camera Detection";
  }
}
async function loadPhoto(url, description, isObjectURL = false) {
  clearCameraSnapshot();
  const ticket = ++imageTicket;
  photo = null; preview.hidden = true; $("empty").hidden = false; display([]); lock();
  try {
    const next = new Image(); next.src = url; await next.decode();
    if (ticket !== imageTicket) return;
    photo = next; preview.hidden = false; $("empty").hidden = true;
    $("file-name").textContent = description; display([]);
    $("status").textContent = "Photo ready. Select Detect objects.";
  } catch {
    if (ticket === imageTicket) $("status").textContent = "This image could not be opened. Choose a JPG, PNG or WebP.";
  } finally {
    if (isObjectURL) URL.revokeObjectURL(url);
    lock();
  }
}
function resetResults() {
  if (!cameraActive) clearCameraSnapshot();
  if (photo) {display([]); $("status").textContent = "Select Detect objects to apply this setting.";}
}
picker.addEventListener("change", () => {
  const file = picker.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
    picker.value = ""; ++imageTicket; photo = null; preview.hidden = true; $("empty").hidden = false; display([]); lock();
    $("file-name").textContent = "No valid image selected";
    $("status").textContent = "Choose a JPG, PNG or WebP image up to 20 MB."; return;
  }
  currentSourceType = "upload";
  loadPhoto(URL.createObjectURL(file), file.name, true);
});
controls.addEventListener("change", resetResults);
$("confidence").addEventListener("input", () => {
  $("threshold").textContent = $("confidence").value + "%"; resetResults();
});
$("detect").addEventListener("click", async () => {
  if (busy || !photo) return;
  busy = true; lock(); display([]); LabExport.clear("single");
  const selection = controls.value === "*" ? models : models.filter(m => m.id === controls.value);
  try {
    const boxes = [];
    const started = performance.now(); let inference = 0;
    for (const model of selection) {
      $("status").textContent = "Running " + model.title + "ΓÇª";
      const session = await Detector.open(model);
      try { const r = await Detector.runFrame(photo, model, Number($("confidence").value)/100, session); boxes.push(...r.boxes); inference += r.inferenceMs; } finally { await session.release(); }
    }
    const elapsed = performance.now() - started;
    boxes.sort((a, b) => b.score - a.score); display(boxes, true);
    LabExport.add("single", $("file-name").textContent, selection, Number($("confidence").value)/100, boxes, inference, elapsed, preview);
    if (globalThis.LabDB) await globalThis.LabDB.record({sourceType:currentSourceType, filename:$("file-name").textContent, models:selection, threshold:Number($("confidence").value)/100, boxes, inferenceMs:inference, processingMs:elapsed});
    $("status").textContent = (boxes.length ? "Detection complete." : "No objects met this threshold.") + " Total processing: " + elapsed.toFixed(0) + " ms (includes model loading).";
  } catch (e) {
    $("status").textContent = "Detection failed. Check the model file and runtime in Network. " + e.message;
  } finally { busy = false; lock(); }
});
async function start() {
  try {
    if (!globalThis.ort) throw new Error("Browser runtime missing from /vendor/.");
    ort.env.wasm.wasmPaths = "/vendor/"; ort.env.wasm.numThreads = 1;
    const response = await fetch("/api/models");
    if (!response.ok) throw new Error("The model list could not be loaded.");
    models = await response.json();
    if (!Array.isArray(models) || !models.length) throw new Error("The model list is empty.");
    for (const m of models) controls.add(new Option(m.title, m.id));
    if (models.length > 1) controls.add(new Option("All listed detectors", "*"));
    if (models.some(m => m.id === "airplane")) controls.value = "airplane";
    $("status").textContent = "Choose a photo or try a sample.";
    const res = await fetch("/samples.json");
    if (res.ok) for (const sample of await res.json()) {
      const button = document.createElement("button"); button.type = "button"; button.textContent = sample.title;
      button.onclick = () => {picker.value = ""; currentSourceType = "sample"; if (models.some(m => m.id === sample.model)) controls.value = sample.model; loadPhoto(sample.file, sample.description);};
      $("samples").append(button);
    }
  } catch (e) {$("status").textContent = e.message;}
  lock();
}
const video = $("camera-source");
const cameraActions = document.querySelector(".camera-actions");
cameraSaveButton = document.createElement("button");
cameraSaveButton.id = "camera-save";
cameraSaveButton.type = "button";
cameraSaveButton.textContent = "Save Camera Detection";
cameraSaveButton.disabled = true;
cameraActions.append(cameraSaveButton);

cameraSaveButton.addEventListener("click", async () => {
  if (!latestCameraDetection) return;
  if (!globalThis.LabDB) {
    $("status").textContent = "Database module is unavailable. Camera detection was not saved.";
    return;
  }
  cameraSaveButton.disabled = true;
  cameraSaveButton.textContent = "Saving...";
  const result = await globalThis.LabDB.record(latestCameraDetection);
  if (result?.saved) {
    cameraSaveButton.textContent = "Saved";
    $("status").textContent = "Camera detection saved to Detection History.";
  } else {
    cameraSaveButton.textContent = "Save Camera Detection";
    cameraSaveButton.disabled = false;
    $("status").textContent = result?.reason === "not-signed-in"
      ? "Sign in first to save a camera detection."
      : "Camera detection could not be saved.";
  }
});

function stopCamera() {
  cameraActive = false;
  cameraStream?.getTracks().forEach(track => track.stop());
  $("camera-stop").disabled = true;
}
$("camera-stop").addEventListener("click", stopCamera);
window.addEventListener("pagehide", stopCamera);
$("camera-start").addEventListener("click", async () => {
  if (busy || !models.length) return;
  clearCameraSnapshot();
  busy = cameraActive = true; ++imageTicket; lock();
  photo = null; display([]); preview.hidden = true; $("empty").hidden = false;
  picker.value = ""; $("file-name").textContent = "Live camera";
  const sessions = [];
  let failure = null;
  try {
    $("status").textContent = "Requesting camera permission...";
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera requires localhost or HTTPS.");
    cameraStream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480}},audio:false});
    if (!cameraActive) return;
    cameraStream.getVideoTracks().forEach(track => track.addEventListener("ended", stopCamera));
    video.srcObject = cameraStream; await video.play();
    const selection = controls.value === "*" ? models : models.filter(m => m.id === controls.value);
    $("status").textContent = "Loading camera models...";
    for (const model of selection) {
      if (!cameraActive) break;
      sessions.push({model, session:await Detector.open(model)});
    }
    const frame = document.createElement("canvas");
    while (cameraActive) {
      if (!video.videoWidth || !video.videoHeight) {await new Promise(r=>setTimeout(r,100)); continue;}
      frame.width = video.videoWidth; frame.height = video.videoHeight;
      frame.getContext("2d").drawImage(video,0,0);
      const boxes = []; let inference = 0; const began = performance.now();
      for (const {model,session} of sessions) {
        if (!cameraActive) break;
        const result = await Detector.runFrame(frame,model,Number($("confidence").value)/100,session);
        boxes.push(...result.boxes); inference += result.inferenceMs;
      }
      if (!cameraActive) break;
      photo = frame; preview.hidden = false; $("empty").hidden = true;
      boxes.sort((a,b)=>b.score-a.score); display(boxes, true);
      const processing = performance.now() - began;
      latestCameraDetection = {
        sourceType: "camera",
        filename: "Live camera capture",
        models: selection,
        threshold: Number($("confidence").value) / 100,
        boxes: boxes.map(box => ({...box})),
        inferenceMs: inference,
        processingMs: processing
      };
      cameraSaveButton.disabled = false;
      cameraSaveButton.textContent = "Save Camera Detection";
      $("camera-info").textContent = "Live camera | ONNX inference: " + inference.toFixed(1) + " ms (sum of selected models)";
      $("status").textContent = (boxes.length ? "Live detection." : "No objects met this threshold.") + " Frame processing: " + processing.toFixed(0) + " ms. Click Save Camera Detection to store this frame.";
      await new Promise(r=>setTimeout(r,100));
    }
  } catch(e) { failure = e.message; }
  finally {
    stopCamera(); video.srcObject = null; cameraStream = null;
    await Promise.allSettled(sessions.map(({session})=>session.release()));
    photo = null; busy = false; lock();
    $("camera-info").textContent = latestCameraDetection ? "Camera is off. Last camera result is available to save." : "Camera is off.";
    $("status").textContent = failure ? "Camera error: " + failure : (latestCameraDetection ? "Camera stopped. You can save the last camera detection or choose another input." : "Camera stopped. Choose a photo or restart camera.");
  }
});
start();