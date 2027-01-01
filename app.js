
'use strict';

const $ = id => document.getElementById(id);
const ZONE = 'America/Lima';
const key = 'december-andrea-2026-opened';
const SPECIAL = [1, 24, 25, 31];

let config, opened = new Set(), currentDate = '', activeDay = null;

// FECHA ADELANTADA: 1 DE ENERO DE 2027
const localDate = () => '2027-01-01';

const dateOf = d => d.date || dateFor(d.day);
const dateText = d => d.label || `${d.day} de diciembre de 2026`;
const validKey = n => Number.isInteger(n) && n >= 1 && n <= 31;

const dateFor = day =>
  day === 1 ? '2027-01-01' :
  `2026-12-${String(day).padStart(2, '0')}`;

try {
  const data = JSON.parse(localStorage.getItem(key) || '[]');
  if (Array.isArray(data)) opened = new Set(data.filter(validKey));
} catch {}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify([...opened]));
  } catch {}
}

function safeUrl(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const u = new URL(value, location.href);
    return (
      u.protocol === 'https:' ||
      u.protocol === 'http:' ||
      (location.protocol === 'file:' && u.protocol === 'file:')
    ) ? u.href : null;
  } catch {
    return null;
  }
}

function render() {
  currentDate = localDate();
  $('calendar').replaceChildren();

  for (const day of config.days) {
    const date = dateOf(day);
    const unlocked = date <= currentDate;
    const today = date === currentDate;
    const seen = opened.has(day.day);

    const b = document.createElement('button');
    b.type = 'button';
    b.className = `day${today ? ' today' : ''}${seen && unlocked ? ' opened' : ''}${SPECIAL.includes(day.day) ? ' special' : ''}${day.cover ? ' wide' : ''}`;
    b.disabled = !unlocked;
    b.setAttribute('aria-label', `${dateText(day)}: ${!unlocked ? 'bloqueado' : seen ? 'abierto' : 'disponible'}`);

    const ico = document.createElement('span');
    ico.className = 'icon';
    ico.setAttribute('aria-hidden', 'true');
    ico.textContent = !unlocked ? '🔒' : seen ? '💌' : '🎁';

    const num = document.createElement('span');
    num.className = 'number';
    num.textContent = day.day;

    const hint = document.createElement('span');
    hint.className = 'hint';
    hint.textContent = !unlocked ? 'Por llegar' : seen ? 'Ver otra vez' : today ? '¡Hoy!' : 'Abrir';

    if (SPECIAL.includes(day.day)) {
      const s = document.createElement('span');
      s.className = 'special-mark';
      s.textContent = '✦';
      s.setAttribute('aria-hidden', 'true');
      b.append(s);
    }

    if (day.cover && unlocked) {
      const frame = document.createElement('span');
      frame.className = 'photo-slot';

      const img = document.createElement('img');
      img.src = day.cover;
      img.alt = '';
      img.onerror = () => frame.classList.add('empty');

      frame.append(img);
      b.append(frame);
    }

    const info = document.createElement('span');
    info.className = 'info';
    info.append(ico, num, hint);
    b.append(info);

    b.addEventListener('click', () => show(day));
    $('calendar').append(b);
  }

  const total = config.days.filter(
    d => opened.has(d.day) && dateOf(d) <= currentDate
  ).length;

  $('progressText').textContent = `${total} / ${config.days.length}`;
  $('progress').max = config.days.length;
  $('progress').value = total;

  const today = config.days.find(d => dateOf(d) === currentDate);

  const ahoraVeEsto = currentDate >= '2027-01-01';

  $('todayBtn').disabled = !today && !ahoraVeEsto;
  $('todayBtn').textContent = ahoraVeEsto
    ? 'Ahora ve esto ✧'
    : today
      ? 'Abrir sorpresa de hoy ✧'
      : 'Calendario completo ♡';
}

function tick() {
  if (!config) return;

  const now = new Date();

  if (localDate(now) !== currentDate) render();

  const next = config.days.find(d => dateOf(d) > currentDate);

  if (!next) {
    $('countLabel').textContent = 'CALENDARIO COMPLETO';
    $('countdown').textContent = '¡Feliz Año Nuevo!';
    return;
  }

  const ms = Math.max(
    0,
    new Date(`${dateOf(next)}T00:00:00-05:00`) - now
  );

  const seconds = Math.ceil(ms / 1000);
  const pad = v => String(v).padStart(2, '0');
  const mes = dateOf(next).startsWith('2027') ? 'ENE' : 'DIC';

  $('countLabel').textContent = `PRÓXIMA SORPRESA · ${next.day} ${mes}`;
  $('countdown').textContent =
    `${pad(Math.floor(seconds / 3600))} : ${pad(Math.floor(seconds / 60) % 60)} : ${pad(seconds % 60)}`;
}

function show(day) {
  if (dateOf(day) > localDate()) return;

  activeDay = day.day;

  $('modalDate').textContent = dateText(day);
  $('modalIcon').textContent = day.icon || '💌';
  $('modalTitle').textContent = day.title;
  $('modalMessage').textContent = day.message;

  const extras = $('modalExtras');
  extras.replaceChildren();

  if (day.cover) {
    const img = document.createElement('img');
    img.className = 'media';
    img.src = day.cover;
    img.alt = '';
    img.onerror = () => img.remove();
    extras.append(img);
  }

  if (day.voucher) {
    const v = document.createElement('div');
    v.className = 'voucher';

    const label = document.createElement('span');
    label.className = 'voucher-label';
    label.textContent = day.voucher.label || 'Canjear';

    const box = document.createElement('div');
    box.className = 'voucher-box';

    const text = document.createElement('strong');
    text.textContent = day.voucher.text || '';

    const note = document.createElement('small');
    note.textContent = day.voucher.note || '';

    box.append(text, note);
    v.append(label, box);
    extras.append(v);
  }

  if (day.media && safeUrl(day.media.src)) {
    const type = day.media.type;

    if (['image', 'audio', 'video'].includes(type)) {
      const el = document.createElement(type === 'image' ? 'img' : type);
      el.className = 'media';
      el.src = safeUrl(day.media.src);

      if (type === 'image') {
        el.alt = day.media.alt || 'Un recuerdo especial';
      } else {
        el.controls = true;
        el.preload = 'metadata';
        if (type === 'video') el.playsInline = true;
      }

      extras.append(el);
    }
  }

  if (day.song && safeUrl(day.song.url)) {
    const a = document.createElement('a');
    a.className = 'song';
    a.href = safeUrl(day.song.url);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `♫ ${day.song.name} · Escuchar ↗`;
    extras.append(a);
  }

  if (day.quiz && Array.isArray(day.quiz.options)) {
    const q = document.createElement('div');
    q.className = 'quiz';

    const title = document.createElement('strong');
    title.textContent = day.quiz.question;
    q.append(title);

    const feedback = document.createElement('p');
    feedback.setAttribute('role', 'status');

    day.quiz.options.forEach((option, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = option;
      b.onclick = () => {
        feedback.textContent = day.quiz.answers?.[i] || '♡';
      };
      q.append(b);
    });

    q.append(feedback);
    extras.append(q);
  }

  $('surpriseDialog').showModal();

  opened.add(day.day);
  save();
  render();

  if (SPECIAL.includes(day.day)) celebrate();
}

function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  for (let i = 0; i < 45; i++) {
    const p = document.createElement('span');
    p.className = 'confetti';
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = ['#ed90b2', '#d3a458', '#fff', '#bd527e'][i % 4];
    p.style.animationDelay = `${Math.random() * .5}s`;

    document.body.append(p);
    setTimeout(() => p.remove(), 2300);
  }
}

function snow() {
  for (let i = 0; i < 24; i++) {
    const f = document.createElement('span');
    f.className = 'flake';
    f.textContent = i % 3 ? '•' : '❄';
    f.style.left = `${Math.random() * 100}%`;
    f.style.fontSize = `${8 + Math.random() * 10}px`;
    f.style.animationDuration = `${8 + Math.random() * 10}s`;
    f.style.animationDelay = `${-Math.random() * 15}s`;
    $('snow').append(f);
  }
}

$('snowBtn').addEventListener('click', () => {
  const on = $('snow').hidden;
  $('snow').hidden = !on;
  $('snowBtn').setAttribute('aria-pressed', String(on));
  $('snowBtn').textContent = on ? '❄ Nieve activada' : '❄ Activar nieve';
});

// BOTÓN: ABRIR DIRECTAMENTE LA SORPRESA DEL 1 DE ENERO
$('todayBtn').addEventListener('click', () => {
  const d = config?.days.find(
    d => d.date === '2027-01-01' || d.day === 1
  );

  if (d) show(d);
});

$('closeDialog').onclick = () => $('surpriseDialog').close();
$('doneBtn').onclick = () => $('surpriseDialog').close();

$('surpriseDialog').addEventListener('click', e => {
  if (e.target === $('surpriseDialog')) $('surpriseDialog').close();
});

$('surpriseDialog').addEventListener('close', () => {
  $('modalExtras').replaceChildren();

  const button = [...$('calendar').children].find(
    b => b.querySelector('.number')?.textContent === String(activeDay)
  );

  button?.focus();
});

const music = $('music');

$('playBtn').addEventListener('click', async () => {
  if (music.paused) {
    await music.play().catch(() => {});
    $('playBtn').textContent = '❚❚ Pausar';
    $('vinyl').classList.add('spinning');
  } else {
    music.pause();
    $('playBtn').textContent = '▶ Reproducir';
    $('vinyl').classList.remove('spinning');
  }
});

$('closeCollage').onclick = () => $('collageDialog').close();

$('collageDialog').addEventListener('close', () => {
  music.pause();
  music.currentTime = 0;
  $('playBtn').textContent = '▶ Reproducir';
  $('vinyl').classList.remove('spinning');
});

$('collageDialog').addEventListener('click', e => {
  if (e.target === $('collageDialog')) $('collageDialog').close();
});

async function init() {
  try {
    const res = await fetch('config.json', { cache: 'no-cache' });
    if (!res.ok) throw Error('No se pudo leer config.json');

    config = await res.json();

    const esperado = i => i < 23 ? i + 9 : 1;

    if (
      !Array.isArray(config.days) ||
      config.days.length !== 24 ||
      config.days.some((d, i) =>
        d.day !== esperado(i) ||
        typeof d.title !== 'string' ||
        typeof d.message !== 'string'
      )
    ) {
      throw Error('Se necesitan 24 días: del 9 al 31 de diciembre y el 1 de enero de 2027.');
    }

    $('recipient').textContent = config.recipient;
    $('sender').textContent = config.sender;

    render();
    tick();
    setInterval(tick, 1000);
    snow();

  } catch (e) {
    config = null;
    $('error').hidden = false;
    $('error').textContent =
      'No se pudo cargar el calendario. Abre la página con Live Server o desde el hosting y revisa config.json. ' + e.message;
  }
}

init();
