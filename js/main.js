import { createScene } from './scene.js';

const sceneAPI = createScene(document.querySelector('.css3-girl'));

const svgGirl = document.getElementById('girlSvg');
const bodyG = document.getElementById('bodyG');
const headG = document.getElementById('headG');
const lid = document.getElementById('lid');
const overlay = document.getElementById('overlay');
const beginBtn = document.getElementById('begin');
const ecg = document.getElementById('ecg');
const ecgCtx = ecg.getContext('2d');
const fx = document.getElementById('fx');
const root = document.documentElement;

const DUR = 52;
const TUNING = 1;

let ac = null;
let started = false;
let elapsed = 0;
let autoStartTimer = null;
const phase = () => Math.min(1, elapsed / DUR);

let clampedX = 0, clampedY = 0;
let blinkTimer = null;
let flatDone = false, tearsOn = false, dullOn = false, worryOn = false;
let nextBeat = 1.1;

const QRS = [0,0,0,1,3,7,13,18,22,18,10,2,-3,-6,-4,0,0,0,2,4,5,3,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
let spikeLen = 0;
const ECG = { samples: new Float32Array(260), idx: 0 };

function lidTo(v, dur) {
  lid.style.transition = 'transform ' + dur + 'ms cubic-bezier(0.55,0,0.45,1)';
  lid.style.transform = 'scaleY(' + v + ')';
}

function doBlink() {
  if (flatDone) return;
  const p = phase();
  if (p >= 0.93) { closeFinal(); return; }
  const struggle = p > 0.42 && Math.random() < 0.4;
  const droopHold = p > 0.55 && Math.random() < 0.45;
  const hold = 120 + Math.random() * 130;
  const v = struggle ? 0.92 : (droopHold ? 0.5 : 1);
  const cd = struggle ? 320 : (droopHold ? 950 : 90);
  lidTo(v, cd);
  setTimeout(() => { lidTo(0, struggle ? 260 : 220); }, hold + (droopHold ? 1700 : 0));
  if (p > 0.6 && Math.random() < 0.3) {
    setTimeout(() => { lidTo(0.85, 140); setTimeout(() => lidTo(0, 180), 170); }, hold + 1000);
  }
  scheduleBlink();
}

function scheduleBlink() {
  const p = phase();
  const lo = p < 0.2 ? 2.2 : p < 0.4 ? 3 : p < 0.6 ? 4.2 : p < 0.8 ? 5.5 : 6.5;
  const hi = p < 0.2 ? 4.5 : p < 0.4 ? 6 : p < 0.6 ? 8 : p < 0.8 ? 10 : 13;
  blinkTimer = setTimeout(doBlink, (lo + Math.random() * (hi - lo)) * 1000 / TUNING);
}

function closeFinal() {
  if (flatDone) return;
  flatDone = true;
  lidTo(1, 2600);
  if (ac) {
    tone(690, 0.25, 0.26, 0);
    tone(690, 0.25, 0.26, 0.45);
    tone(690, 0.25, 0.26, 0.9);
    tone(430, 5.5, 0.18, 1.45, 'triangle');
    setTimeout(() => document.body.classList.add('end'), 1700);
  } else {
    document.body.classList.add('end');
  }
}

function tone(freq, dur, vol, delay, type) {
  type = type || 'sine';
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = type; o.frequency.value = freq;
  const g = ac.createGain();
  o.connect(g); g.connect(ac.destination);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.025);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}

function thump() {
  if (!ac) return;
  const t = ac.currentTime;
  const beats = [[0, 52, 0.8], [0.26, 45, 0.5]];
  for (let i = 0; i < beats.length; i++) {
    const dt = beats[i][0], f = beats[i][1], vol = beats[i][2];
    const o = ac.createOscillator();
    o.type = 'sine'; o.frequency.value = f;
    const g = ac.createGain();
    o.connect(g); g.connect(ac.destination);
    g.gain.setValueAtTime(0.0001, t + dt);
    g.gain.exponentialRampToValueAtTime(vol, t + dt + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.19);
    o.start(t + dt); o.stop(t + dt + 0.25);
  }
}

function ecgScr(v) { ECG.samples[ECG.idx] = v; ECG.idx = (ECG.idx + 1) % ECG.samples.length; }
function ecgSpike() { spikeLen = QRS.length; }

function ecgDraw() {
  ecgCtx.clearRect(0, 0, ecg.width, ecg.height);
  ecgCtx.strokeStyle = '#ff2b45';
  ecgCtx.lineWidth = 1.6;
  ecgCtx.shadowColor = '#ff2b45';
  ecgCtx.shadowBlur = 8;
  ecgCtx.beginPath();
  const N = ECG.samples.length;
  for (let i = 0; i < N; i++) {
    const s = ECG.samples[(ECG.idx + i) % N];
    const x = i / N * ecg.width;
    const y = ecg.height / 2 + s * 1.9;
    if (i === 0) ecgCtx.moveTo(x, y); else ecgCtx.lineTo(x, y);
  }
  ecgCtx.stroke();
}

function start() {
  if (started) return;
  started = true;
  if (autoStartTimer) clearTimeout(autoStartTimer);
  ac = new (window.AudioContext || window.webkitAudioContext)();
  overlay.classList.add('gone');
  nextBeat = 1.1;
  lidTo(0, 0);
  scheduleBlink();
  scheduleFlick();
}

function scheduleFlick() {
  const p = phase();
  const base = p > 0.75 ? 320 : p > 0.45 ? 1700 : 4600;
  setTimeout(() => {
    fx.classList.add('flicker');
    setTimeout(() => fx.classList.remove('flicker'), 240);
    scheduleFlick();
  }, base + Math.random() * base);
}

window.addEventListener('pointermove', (e) => {
  clampedX = (e.clientX / window.innerWidth - 0.5) * 2;
  clampedY = (e.clientY / window.innerHeight - 0.5) * 2;
  root.style.setProperty('--cursor-x', `${(e.clientX / window.innerWidth) * 100}%`);
  root.style.setProperty('--cursor-y', `${(e.clientY / window.innerHeight) * 100}%`);
});

beginBtn.addEventListener('click', start);
overlay.addEventListener('click', start);
autoStartTimer = window.setTimeout(() => {
  if (!started) start();
}, 1100);

let last = performance.now();
let orbit = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (started) {
    elapsed += dt * TUNING;
    orbit += dt;
  }
  const p = phase();
  const t = orbit;

  sceneAPI.input.mx = clampedX;
  sceneAPI.input.my = clampedY;
  sceneAPI.input.dolly = p > 0.9 ? Math.min(1, (p - 0.9) / 0.1) : 0;

  if (started && p < 0.97) {
    const amp = 0.032 * (1 - p * 0.6);
    const period = 3.6 + p * 2.6;
    bodyG.style.transform = 'scaleY(' + (1 + amp * (0.5 + 0.5 * Math.sin(elapsed * 2 * Math.PI / period))) + ')';
  }

  if (started && elapsed >= nextBeat) {
    if (p < 0.9) {
      thump();
      sceneAPI.heartPulse();
      ecgSpike();
      const iv = p < 0.2 ? 0.95 : p < 0.45 ? 1.3 : p < 0.7 ? 1.75 : p < 0.85 ? 2.4 : 3.4 + Math.random() * 0.8;
      nextBeat = elapsed + iv;
    } else if (!flatDone) {
      closeFinal();
    }
  }
  if (started && p >= 1 && !flatDone) closeFinal();

  if (!tearsOn && p >= 0.45) { tearsOn = true; document.body.classList.add('tears'); }
  if (!dullOn && p >= 0.6) { dullOn = true; svgGirl.classList.add('dull'); }
  if (!worryOn && p >= 0.4) { worryOn = true; svgGirl.classList.add('worry'); }
  if (p >= 0.7) headG.classList.add('tremble');

  if (flatDone) {
    ecgScr((Math.random() - 0.5) * 0.4);
  } else if (spikeLen > 0) {
    ecgScr(QRS[QRS.length - spikeLen] * 1.5);
    spikeLen--;
  } else {
    ecgScr((Math.random() - 0.5) * 0.6);
  }
  ecgDraw();

  sceneAPI.render(dt, t);
}

const g1 = document.querySelector('.grain.g1');
const g2 = document.querySelector('.grain.g2');
setInterval(() => {
  const a = (Math.random() * 300).toFixed(0) + 'px ' + (Math.random() * 300).toFixed(0) + 'px';
  const b = (Math.random() * 300).toFixed(0) + 'px ' + (Math.random() * 300).toFixed(0) + 'px';
  g1.style.backgroundPosition = a;
  g2.style.backgroundPosition = b;
}, 110);

window.addEventListener('resize', sceneAPI.resize);

requestAnimationFrame(loop);