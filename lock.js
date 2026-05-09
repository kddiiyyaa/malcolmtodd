/**
 * THE VAULT — lock.js
 * Teachable Machine Image Lock (single lock)
 *
 * ===================================================
 * HOW TO CONNECT YOUR TEACHABLE MACHINE MODEL:
 * ===================================================
 *
 * LOCK 1 — IMAGE MODEL:
 *   1. Go to https://teachablemachine.withgoogle.com/
 *   2. New Project → Image Project → Standard
 *   3. Class 1: "Class 1" — tiger claw hand sign
 *      Class 2: "Class 2" — anything else
 *   4. Train → Export Model → Upload → copy the URL
 *   5. Paste it in MODEL1_URL below (keep trailing slash!)
 *
 * DEMO MODE:
 *   Leave MODEL1_URL as "" to auto-unlock after 3s
 *   so you can test the design without a trained model.
 * ===================================================
 */

const MODEL1_URL = "https://teachablemachine.withgoogle.com/models/FokISEuxc/";
const LOCK1_TARGET_CLASS = "Class 1";
const CONFIDENCE_THRESHOLD = 0.75;

// ---- State ----
let lock1Unlocked = false;
let imageModel = null;
let camStream = null;
let rafId = null;

// ---- Only run on index page ----
const isIndex = !!document.getElementById('lock1Card');
if (isIndex) init();

function init() {
  const n1 = document.getElementById('model1UrlDisplay');
  if (n1) n1.textContent = MODEL1_URL ? `MODEL: ${MODEL1_URL}` : '⚠ Paste your Teachable Machine URL into MODEL1_URL in lock.js';

  document.getElementById('startCam1').addEventListener('click', startLock1);
}

/* ============================================================
   LOCK 1 — IMAGE (tiger claw sign)
   ============================================================ */
async function startLock1() {
  const btn = document.getElementById('startCam1');
  btn.textContent = '⏳ Loading…';
  btn.disabled = true;

  if (!MODEL1_URL) {
    setLabel1('🐯 Demo mode — unlocking in 3 s…');
    document.getElementById('camOverlay1').classList.add('hidden');
    setTimeout(unlockLock1, 3000);
    return;
  }

  try {
    imageModel = await tmImage.load(MODEL1_URL + 'model.json', MODEL1_URL + 'metadata.json');
    const video = document.getElementById('webcam1');
    camStream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = camStream;
    await new Promise(r => video.addEventListener('loadeddata', r, { once: true }));
    document.getElementById('camOverlay1').classList.add('hidden');
    setLabel1('📸 Scanning…');
    predictLoop();
  } catch (e) {
    console.error(e);
    setLabel1('⚠ Camera/model error — see console.');
    btn.textContent = '▶ RETRY';
    btn.disabled = false;
  }
}

async function predictLoop() {
  if (lock1Unlocked) return;
  const video = document.getElementById('webcam1');
  if (!imageModel || video.readyState < 2) { rafId = requestAnimationFrame(predictLoop); return; }

  const preds = await imageModel.predict(video);
  const hit = preds.find(p => p.className === LOCK1_TARGET_CLASS);
  const conf = hit ? hit.probability : 0;

  document.getElementById('result1Fill').style.width = (conf * 100) + '%';
  setLabel1(`${LOCK1_TARGET_CLASS}: ${(conf * 100).toFixed(0)}% confidence`);

  if (conf >= CONFIDENCE_THRESHOLD) { unlockLock1(); return; }
  rafId = requestAnimationFrame(predictLoop);
}

function unlockLock1() {
  if (lock1Unlocked) return;
  lock1Unlocked = true;
  if (camStream) camStream.getTracks().forEach(t => t.stop());
  if (rafId) cancelAnimationFrame(rafId);

  const card = document.getElementById('lock1Card');
  card.classList.add('unlocked');
  document.getElementById('lock1Icon').textContent = '🔓';
  document.getElementById('result1Fill').style.width = '100%';
  document.getElementById('result1Fill').style.background = '#3a8c2a';
  setLabel1('✅ TIGER SIGN DETECTED — you\'re in!');

  updateProgress();
}

function setLabel1(t) { document.getElementById('result1Label').textContent = t; }

/* ============================================================
   PROGRESS + ENTER BUTTON
   ============================================================ */
function updateProgress() {
  document.getElementById('progressBar').style.width = '100%';
  document.getElementById('progressLabel').textContent = '1 / 1 UNLOCKED';

  const wrap = document.getElementById('enterWrap');
  wrap.style.opacity = '1';
  wrap.style.pointerEvents = 'auto';
  setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
}

/* ---- Page fade in ---- */
document.addEventListener('DOMContentLoaded', () => {
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.6s ease';
  requestAnimationFrame(() => requestAnimationFrame(() => { document.body.style.opacity = '1'; }));
});