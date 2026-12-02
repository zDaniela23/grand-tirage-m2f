/* ENVIRONNEMENT DE TEST — jamais publié (le dossier test-env/ n'est pas copié dans le site).
 * Données fictives en mémoire du navigateur uniquement : aucun lien avec les vrais résultats. */
(function () {
  'use strict';
  var KEY = 'm2f-test-draws', P = window.AQM_PARTICIPANTS, A = window.AQM;
  var draws = [];
  try { draws = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { draws = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(draws)); } catch (e) {} }

  // Horloge simulée (heure de Paris) qui continue d'avancer en temps réel.
  var offset = A.scheduled(1).getTime() - 30 * 60000 - Date.now(); // par défaut : 1er déc. 8 h 30
  function now() { return new Date(Date.now() + offset); }
  function setNow(d) { offset = d.getTime() - Date.now(); }

  function rand(n) { var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
  function makeDraw(day, at, forceJeromeCal) {
    var ids = P.map(function (p) { return p.id; });
    for (var i = 0; i < 3; i++) { var j = i + rand(ids.length - i), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    var w = ids.slice(0, 3);
    if (forceJeromeCal) {
      var k = w.indexOf('ludovic-gourdy');
      if (k >= 0) { w[k] = w[forceJeromeCal - 1]; }
      w[forceJeromeCal - 1] = 'ludovic-gourdy';
    }
    var sch = A.scheduled(day), exec = at && at > sch ? at : new Date(sch.getTime() + rand(240) * 1000);
    return { schema: 2, date: A.ds(day), day: day, test: true, sealedAt: new Date(Date.UTC(2026, 10, 28, 11)).toISOString(), executedAt: exec.toISOString(),
      winners: w.map(function (id, i) { return { calendar: i + 1, participantId: id, name: P.filter(function (p) { return p.id === id; })[0].name }; }) };
  }
  function sealAllTest() { draws = []; for (var d = 1; d <= 24; d++) draws.push(makeDraw(d)); save(); }
  function has(day) { return draws.some(function (d) { return d.day === day; }); }
  function drawDue() {
    var n = now(), c = 0;
    for (var d = 1; d <= 24; d++) if (n >= A.scheduled(d) && !has(d)) { draws.push(makeDraw(d, n)); c++; }
    save(); app.load(); return c;
  }

  if (draws.length !== 24) sealAllTest();
  var app = A.start({ catchUp: ['2026-12-01', '2026-12-02'],
    photoBase: '../docs/photos/',
    now: now,
    seenKey: 'm2f-test-vus',
    loadDraws: function () { var n = now(); return draws.filter(function (d) { return A.scheduled(d.day) <= n; }); } // comme en prod : rien avant 13 h
  });

  // ---------- Panneau ----------
  var css = document.createElement('style');
  css.textContent = '.tp-banner{position:fixed;top:0;left:0;right:0;z-index:3000;background:repeating-linear-gradient(45deg,#b00020 0 14px,#8a0018 14px 28px);color:#fff;font:700 12px/1.2 system-ui;text-align:center;padding:6px;letter-spacing:.08em}' +
    '.tp{position:fixed;left:10px;bottom:10px;z-index:3000;width:min(340px,calc(100vw - 20px));max-height:78vh;overflow:auto;background:#111a;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;border:1px solid #ff4d6a;border-radius:14px;font:13px/1.4 system-ui;box-shadow:0 10px 40px #000a}' +
    '.tp summary{cursor:pointer;padding:10px 14px;font-weight:700;background:#b00020;border-radius:13px;list-style:none}.tp[open] summary{border-radius:13px 13px 0 0}' +
    '.tp .b{padding:10px 14px;display:grid;gap:8px}.tp label{display:grid;gap:3px;font-size:12px;opacity:.9}.tp input,.tp select{font:inherit;padding:6px;border-radius:8px;border:1px solid #555;background:#222;color:#fff}' +
    '.tp button{font:inherit;padding:8px 10px;border-radius:8px;border:0;background:#2a3b33;color:#fff;cursor:pointer;text-align:left}.tp button:hover{background:#3c5a4c}.tp .gold{background:linear-gradient(180deg,#f5d77a,#c9a24a);color:#211}.tp .red{background:#6a1124}' +
    '.tp .row{display:grid;grid-template-columns:1fr 1fr;gap:6px}.tp .clock{font:600 13px ui-monospace,monospace;color:#ffd35a}.tp hr{border:0;border-top:1px solid #444;margin:2px 0}.reveal-close,.sound-btn{top:48px!important}.tp{bottom:84px!important}.tp:not([open]){width:auto}';
  document.head.appendChild(css);
  var banner = document.createElement('div');
  banner.className = 'tp-banner';
  banner.textContent = '⚠ ENVIRONNEMENT DE TEST — données fictives, aucun effet sur les vrais résultats';
  document.body.appendChild(banner);

  var box = document.createElement('details');
  box.className = 'tp'; box.open = window.innerWidth > 700;
  box.innerHTML = '<summary>🧪 Panneau de test</summary><div class="b">' +
    '<div>Heure simulée (Paris) : <span class="clock" id="tp-clock"></span></div>' +
    '<label>Choisir une date et une heure<input type="datetime-local" id="tp-dt" min="2026-11-25T00:00" max="2026-12-31T23:59"></label>' +
    '<div class="row"><button id="tp-h">+1 heure</button><button id="tp-d">+1 jour</button></div>' +
    '<div class="row"><button id="tp-859">Jour J 12 h 59</button><button id="tp-901">Jour J 13 h 01</button></div>' +
    '<button id="tp-draw">🎲 Refaire les 24 tirages de test</button>' +
    '<button id="tp-all">📅 Simuler les 24 journées</button><hr>' +
    '<label>Calendrier gagné par Ludovic<select id="tp-cal"><option value="1">Calendrier 1</option><option value="2" selected>Calendrier 2</option><option value="3">Calendrier 3</option></select></label>' +
    '<button class="gold" id="tp-jer">🏆 Tirage du jour avec Ludovic gagnant + ouverture</button>' +
    '<button class="gold" id="tp-show">🎆 Lancer uniquement le show de Ludovic</button>' +
    '<button id="tp-normal">🎁 Ouvrir un tirage sans Ludovic</button>' +
    '<button id="tp-fw">✨ Tester les feux d\'artifice</button>' +
    '<button id="tp-snd">🔊 Activer le son et tester la fanfare</button><hr>' +
    '<button id="tp-lock">🔐 Tester le vrai verrou temporel (scellé pour dans 15 s)</button>' +
    '<small id="tp-lock-msg" style="opacity:.8"></small>' +
    '<button id="tp-real">📡 Ouvrir les vrais tirages officiels déjà déverrouillés</button><hr>' +
    '<button class="red" id="tp-clear">🗑 Réinitialiser le test</button>' +
    '<small style="opacity:.7">Tirages de test : <b id="tp-n">0</b>. Ils restent dans ce navigateur uniquement.</small></div>';
  document.body.appendChild(box);
  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var p = A.paris(now());
    $('tp-clock').textContent = pad(p.day) + '/' + pad(p.month) + '/' + p.year + ' ' + pad(p.hour) + ':' + pad(p.minute) + ':' + pad(p.second);
    $('tp-n').textContent = draws.length;
  }
  setInterval(tick, 1000); tick();
  function refresh() { app.load(); tick(); }
  function today() { var p = A.paris(now()); return p.month === 12 && p.day >= 1 && p.day <= 24 ? p.day : null; }

  $('tp-dt').addEventListener('change', function (e) {
    var v = e.target.value; if (!v) return;
    var m = v.match(/(\d+)-(\d+)-(\d+)T(\d+):(\d+)/), y = +m[1], mo = +m[2], d = +m[3], hh = +m[4], mi = +m[5];
    setNow(A.wallToUtc(y, mo, d, hh, mi)); refresh();
  });
  $('tp-h').onclick = function () { offset += 3600000; refresh(); };
  $('tp-d').onclick = function () { offset += 86400000; refresh(); };
  $('tp-859').onclick = function () { var d = today() || 1; setNow(new Date(A.scheduled(d).getTime() - 60000)); refresh(); };
  $('tp-901').onclick = function () { var d = today() || 1; setNow(new Date(A.scheduled(d).getTime() + 60000)); refresh(); };
  $('tp-draw').onclick = function () { sealAllTest(); app.seen = {}; try { localStorage.removeItem('m2f-test-vus'); } catch (e) {} refresh(); app.toast('24 nouveaux tirages de test préparés.'); };
  $('tp-all').onclick = function () { setNow(new Date(A.scheduled(24).getTime() + 3 * 3600000)); refresh(); app.toast('Simulation : 24 décembre.'); };
  $('tp-jer').onclick = function () { box.open = false;
    var d = today();
    if (!d) { d = 1; }
    if (now() < A.scheduled(d)) setNow(new Date(A.scheduled(d).getTime() + 60000));
    draws = draws.filter(function (x) { return x.day !== d; });
    var rec = makeDraw(d, now(), +$('tp-cal').value);
    draws.push(rec); save(); refresh();
    app.reveal(rec);
  };
  $('tp-show').onclick = function () { box.open = false; app.closeReveal(); app.jeromeShow(P.filter(function (p) { return p.id === 'ludovic-gourdy'; })[0], +$('tp-cal').value); };
  $('tp-normal').onclick = function () { box.open = false;
    var rec; do { rec = makeDraw(today() || 1, now()); } while (rec.winners.some(function (w) { return w.participantId === 'ludovic-gourdy'; }));
    app.reveal(rec);
  };
  $('tp-fw').onclick = function () { box.open = false; window.AQM_FX.fireworks(5000); };
  $('tp-snd').onclick = function () { if (!window.AQM_SOUND.enabled) window.AQM_SOUND.set(true); window.AQM_SOUND.fanfare(); };
  $('tp-clear').onclick = function () { sealAllTest(); app.seen = {}; try { localStorage.removeItem('m2f-test-vus'); } catch (e) {} refresh(); app.toast('Test réinitialisé.'); };
  // Vrai verrou drand : on scelle un tirage fictif pour dans ~15 s, puis on tente de l'ouvrir.
  $('tp-lock').onclick = function () {
    var msg = $('tp-lock-msg'), T = window.AQMTlock, round = T.roundFor(Date.now() + 15000), rec = makeDraw(today() || 1, now());
    msg.textContent = 'Scellement…';
    T.encrypt(round, JSON.stringify(rec)).then(function (ct) {
      var t0 = Date.now();
      msg.textContent = 'Scellé. Tentative d\'ouverture immédiate…';
      return T.decrypt(ct).then(function () { msg.textContent = '❌ Ouvert trop tôt (anormal) !'; }, function () {
        msg.textContent = '✅ Illisible avant l\'heure. Ouverture prévue à ' + new Date(T.timeOf(round)).toLocaleTimeString('fr-FR') + '…';
        (function retry() {
          setTimeout(function () {
            T.decrypt(ct).then(function (txt) {
              msg.textContent = '✅ Déverrouillé par le réseau drand ' + Math.round((Date.now() - t0) / 1000) + ' s après scellement.';
              box.open = false; app.reveal(JSON.parse(txt));
            }, retry);
          }, 2000);
        })();
      });
    }).catch(function (e) { msg.textContent = 'Erreur : ' + e.message; });
  };
  // Lecture du vrai fichier officiel (fonctionne seulement si la page est servie en http(s)).
  $('tp-real').onclick = function () {
    window.AQM_UNSEAL('../docs/data/tirages-scelles.json')().then(function (list) {
      app.toast(list.length + ' tirage(s) officiel(s) déverrouillé(s) à ce jour (les autres restent scellés).');
    }, function (e) { app.toast('Lecture impossible ici (' + e.message + '). Ouvrez plutôt le site en ligne.'); });
  };
  window.AQM_TEST = { app: app, draws: function () { return draws; } };
})();
