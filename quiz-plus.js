// SNT Quiz Plus: quiz.html ke main script ke BAAD load hota hai
(() => {
const show = html => { $('over').innerHTML = `<div class="card">${html}<br><button class="pri" onclick="$('over').style.display='none'">बंद करें</button></div>`; $('over').style.display = 'block'; };
const courses = () => [].concat(currentStudent.courses || []).join(', ') || '---';
const myResults = async () => Object.values((await db.ref('exam_results').orderByChild('studentId').equalTo(currentStudent.studentId).once('value')).val() || {}).sort((a, b) => (a.day || '').localeCompare(b.day || ''));
const pct = r => Math.round(r.score * 100 / r.totalQuestions);

function profile() {
  const s = currentStudent;
  show(`<h2>👤 Profile</h2><p><b>${esc(s.name)}</b></p><p>ID: ${esc(s.studentId)}</p><p>Course: ${esc(courses())}</p><p>Admission: ${esc(s.admissionDate || s.registrationDate || s.date || '---')}</p>`);
}

async function history() {
  const r = await myResults();
  if (!r.length) return show('<h2>History</h2><p>अभी कोई exam नहीं दिया।</p>');
  show(`<h2>📈 History</h2><p>Best score: <b>${Math.max(...r.map(pct))}%</b> • कुल exam: <b>${r.length}</b></p>` +
    r.slice(-10).reverse().map(x => `<div class="item">${esc(x.date)}: ${pct(x)}%<div style="height:8px;background:#f39200;width:${pct(x)}%"></div></div>`).join(''));
}

async function toppers() {
  const all = Object.values((await db.ref('exam_results').once('value')).val() || {});
  const best = {};
  all.filter(r => r.courseName === courses()).forEach(r => { if (!best[r.studentId] || pct(r) > pct(best[r.studentId])) best[r.studentId] = r; });
  show('<h2>🏆 Course Toppers</h2>' + (Object.values(best).sort((a, b) => pct(b) - pct(a)).slice(0, 10).map((r, i) => `<div class="item">${i + 1}. ${esc(r.studentName)}: <b>${pct(r)}%</b></div>`).join('') || '<p>अभी कोई result नहीं।</p>'));
}

// Menu buttons
const box = document.createElement('div');
box.className = 'grid2'; box.style.marginTop = '14px';
[['👤 Profile', profile], ['📈 History', history], ['🏆 Toppers', toppers],
 ['🌙 Dark mode', () => document.body.classList.toggle('dark')],
 ['🔠 Font size', () => document.body.style.zoom = document.body.style.zoom === '1.15' ? '1' : '1.15']
].forEach(([t, fn]) => {
  const b = document.createElement('button'); b.textContent = t;
  b.onclick = () => Promise.resolve(fn()).catch(e => alert('Error: ' + e.message));
  box.append(b);
});
$('limit-screen').querySelector('.box').append(box);

document.head.insertAdjacentHTML('beforeend', `<style>body.dark,body.dark .card,body.dark .box{background:#111827;color:#e5e7eb}body.dark #opts div.sel{background:#1e3a8a}body.dark #q-hi{color:#cbd5e1}
@media print{body>*:not(#over){display:none!important}#over{display:block!important;position:static;background:#fff}#over button{display:none}}</style>`);

// Birthday wish
const oldGo = window.goToLimitSelection;
window.goToLimitSelection = () => {
  oldGo();
  if (!currentStudent) return;
  const p = String(currentStudent.dob).split(/[-/]/), n = new Date();
  const [day, mon] = p[0].length === 4 ? [p[2], p[1]] : [p[0], p[1]];
  if (+day === n.getDate() && +mon === n.getMonth() + 1) alert(`🎂 Happy Birthday, ${currentStudent.name}!`);
};

// Options shuffle
const oldPick = window.pickQuestions;
window.pickQuestions = () => oldPick().map(q => {
  const order = shuffle(q.ae.map((_, i) => i));
  return { ...q, ae: order.map(i => q.ae[i]), ah: q.ah && order.map(i => q.ah[i]), c: order.indexOf(q.c) };
});

// Login के बाद: निर्देश → student details → exam setup
function gate() {
  const c = currentStudent;
  const dob = String(c.dob || '').replace(/^(\d{4})[-/](\d{2})[-/](\d{2})$/, '$3/$2/$1');
  const rows = [['कोर्स', [].concat(c.courses || c.course || []).join(', ')], ['Student ID', c.studentId], ['नाम', c.name],
    ['जन्म तिथि', dob], ['मोबाइल नंबर', c.mobile || c.phone], ['पिता का नाम', c.fatherName || c.fname]];
  $('limit-screen').style.display = 'none';
  document.body.insertAdjacentHTML('beforeend', `<div id="gate" class="screen"><div class="box">
    <div id="rules">
      <h2>परीक्षा के निर्देश</h2>
      <p>शुरू करने से पहले सभी नियम ध्यान से पढ़ें।</p>
      <ol>
        <li>आप 25, 50, 75 या 100 सवाल चुन सकते हैं। हर सवाल के लिए ${SEC_PER_Q} सेकंड मिलते हैं।</li>
        <li>हर सही जवाब का 1 अंक है, negative marking नहीं है।</li>
        <li>पास होने के लिए ${PASS}% अंक चाहिए।</li>
        ${ONE_PER_DAY ? '<li>एक दिन में सिर्फ़ एक exam दे सकते हैं।</li>' : ''}
        <li>तीसरी बार tab बदलने पर exam अपने आप submit हो जाएगा।</li>
        <li>Exam के दौरान camera और full screen चालू रखें।</li>
        <li>🟩 Answered, 🟥 छोड़ा हुआ, 🟪 Review</li>
      </ol>
      <label class="agree"><input type="checkbox" id="agree"> मैंने सभी निर्देश पढ़ लिए हैं और नकल नहीं करूँगा/करूँगी।</label>
      <button class="pri wide" id="g-next" hidden>Next</button>
    </div>
    <div id="info" hidden>
      <h2>अपनी जानकारी जाँचें</h2>
      <img id="g-pic" src="${esc(c.profilePicture || '')}" alt="Student photo">
      <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v || '---')}</dd>`).join('')}</dl>
      <button class="pri wide" id="g-go">आगे बढ़ें</button>
      <button class="wide" onclick="location.reload()">यह मेरी जानकारी नहीं है</button>
    </div>
  </div></div>`);
  $('agree').onchange = e => $('g-next').hidden = !e.target.checked;
  $('g-next').onclick = () => { $('rules').hidden = true; $('info').hidden = false; $('gate').scrollTop = 0; };
  $('g-go').onclick = () => { $('gate').remove(); $('limit-screen').style.display = 'flex'; };
}

const loginGo = window.goToLimitSelection;
window.goToLimitSelection = () => {
  loginGo();
  if (currentStudent && !S && !$('gate')) gate(); // अधूरा exam हो तो सीधे वहीं से शुरू
};

document.head.insertAdjacentHTML('beforeend', `<style>#gate{align-items:flex-start}#gate .box{margin:auto}
#rules ol{text-align:left;padding-left:20px;font-size:14px;line-height:1.6}#rules li{margin-bottom:6px}
.agree{display:flex;gap:10px;align-items:flex-start;text-align:left;font-weight:600;font-size:14px;cursor:pointer}.agree input{width:20px;height:20px;margin:0;flex:none}
#g-pic{width:110px;height:130px;object-fit:cover;border-radius:12px;border:3px solid #f39200}
#info dl{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;text-align:left;font-size:14px}#info dt{color:#64748b}#info dd{margin:0;font-weight:600;overflow-wrap:anywhere}</style>`);

// Start दबाने पर countdown
const oldStart = window.startVerification;
window.startVerification = async () => {
  document.documentElement.requestFullscreen?.().catch(() => {});
  $('over').style.display = 'block';
  for (let i = 5; i > 0; i--) { $('over').innerHTML = `<div class="card"><p>Exam शुरू हो रहा है</p><h1>${i}</h1></div>`; await new Promise(r => setTimeout(r, 1000)); }
  $('over').style.display = 'none';
  await oldStart();
};

// Exam hall: subject tabs, counts, watermark, camera, net status
const pickShuffled = window.pickQuestions;
window.pickQuestions = () => pickShuffled().sort((a, b) => a.sub.localeCompare(b.sub));

const oldLaunch = window.launchExam;
let stream = null;
window.launchExam = () => {
  const tabs = document.createElement('div'), counts = document.createElement('p'), cam = document.createElement('video');
  tabs.className = 'nav'; tabs.style.margin = '0 0 12px';
  [...new Set(S.qs.map(q => q.sub))].forEach(sub => {
    const b = document.createElement('button'); b.textContent = sub;
    b.onclick = () => loadQuestion(S.qs.findIndex(q => q.sub === sub));
    tabs.append(b);
  });
  document.querySelector('.qa').prepend(tabs);
  counts.id = 'counts'; counts.style.fontSize = '13px'; side.insertBefore(counts, $('pal'));
  oldLaunch();
  if (S.done) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="mark">${esc((currentStudent.studentId + '   ').repeat(150))}</div>
    <div id="status"></div><button id="full" class="red" hidden>⚠️ Full screen में लौटें</button>`);
  $('full').onclick = () => document.documentElement.requestFullscreen?.().catch(() => {});
  cam.id = 'cam'; cam.autoplay = cam.muted = cam.playsInline = true; document.body.append(cam);
  navigator.mediaDevices?.getUserMedia({ video: true }).then(s => {
    if (S.done) return s.getTracks().forEach(t => t.stop());
    stream = s; cam.srcObject = s;
  }).catch(() => cam.remove());
  const net = () => $('status').textContent = navigator.onLine ? '🟢 Online' : '🔴 Internet बंद है, page बंद न करें';
  addEventListener('online', net); addEventListener('offline', net); net();
  document.addEventListener('fullscreenchange', () => { if (!S.done) $('full').hidden = !!document.fullscreenElement; });
};

const oldLoad = window.loadQuestion;
window.loadQuestion = i => {
  oldLoad(i);
  const el = $('counts'); if (!el) return;
  const ans = S.ans.filter(a => a !== null).length;
  el.textContent = `Answered ${ans} • Not answered ${S.qs.length - ans} • Review ${S.rev.filter(Boolean).length} • Not visited ${S.seen.filter(x => !x).length}`;
};

['copy', 'cut', 'paste'].forEach(e => document.addEventListener(e, ev => { if (!ev.target.closest('input')) ev.preventDefault(); }));
addEventListener('beforeunload', e => { if (S && !S.done) e.preventDefault(); });

document.head.insertAdjacentHTML('beforeend', `<style>#mark{position:fixed;inset:0;z-index:4;overflow:hidden;pointer-events:none;opacity:.06;font:700 20px monospace;word-spacing:30px;line-height:4;transform:rotate(-20deg) scale(1.5)}
#cam{position:fixed;left:8px;bottom:8px;width:90px;border-radius:10px;z-index:25;transform:scaleX(-1);background:#000}
#status{position:fixed;right:8px;bottom:8px;z-index:25;background:#fff;color:#14213d;border-radius:20px;padding:4px 10px;font-size:12px}
#full{position:fixed;left:50%;bottom:50px;transform:translateX(-50%);z-index:55}#exam{padding-bottom:130px}</style>`);

$('opts').ondblclick = () => clearAns();

// आखिरी 5 minute की beep
let beeped = false;
setInterval(() => {
  if (beeped || !S || S.done) return;
  const left = (S.end - Date.now()) / 1000;
  if (left > 300 || left < 290) return;
  beeped = true;
  try { const a = new AudioContext(), o = a.createOscillator(); o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.6); } catch (e) {}
  navigator.vibrate?.(500);
}, 1000);

// Result: accuracy, weak subject, marksheet, share
const oldEnd = window.finalize;
window.finalize = () => {
  if (finished) return;
  oldEnd();
  stream?.getTracks().forEach(t => t.stop());
  ['cam', 'mark', 'status', 'full'].forEach(id => $(id)?.remove());
  if (document.fullscreenElement) document.exitFullscreen();
  const done = S.ans.filter(a => a !== null).length, score = S.qs.filter((q, i) => S.ans[i] === q.c).length;
  const subs = {};
  S.qs.forEach((q, i) => { const x = subs[q.sub] ||= [0, 0]; x[1]++; if (S.ans[i] === q.c) x[0]++; });
  const weak = Object.entries(subs).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0][0];
  const card = $('over').querySelector('.card');
  card.insertAdjacentHTML('beforeend', `<p>Accuracy: <b>${done ? Math.round(score * 100 / done) : 0}%</b></p><p>ज़्यादा मेहनत करें: <b>${esc(weak)}</b></p><button id="pdf">📄 PDF Marksheet</button> <button id="share">📤 Share</button>`);
  $('pdf').onclick = () => window.print();
  $('share').onclick = () => {
    const text = `${currentStudent.name} - SNT Exam: ${score}/${S.qs.length}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text));
  };
};
})();
