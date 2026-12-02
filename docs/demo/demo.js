/* VERSION DÉMO — même site, même verrou temporel, mais une case s'ouvre toutes les 10 minutes.
 * Tirages FICTIFS (fichier demo-scelles.json), sans aucun lien avec les vrais tirages de décembre. */
(function () {
  'use strict';
  var A = window.AQM, T = window.AQMTlock;
  var STEP = 10 * 60 * 1000, SCALE = 144;            // 10 min réelles = 1 journée du calendrier
  var V0 = A.scheduled(1).getTime();                  // « 1er décembre 13 h » virtuel
  var data = null, cache = {};

  function fmtTime(ms, withDay) {
    var o = { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' };
    if (withDay) { o.weekday = 'short'; o.day = 'numeric'; }
    return new Intl.DateTimeFormat('fr-FR', o).format(new Date(ms)).replace(':', ' h ');
  }
  // UN SEUL calendrier de démo, identique pour tout le monde (aucun lien à partager) :
  // la case 1 s'ouvre le 02/12 à 15 h, puis une case toutes les 10 min ;
  // après la case 24, un nouveau cycle de 24 cases recommence (cycles de 4 h).
  var FIRST = A.wallToUtc(2026, 12, 2, 15, 0).getTime(), CYCLE = 24 * STEP;
  var START = Date.now() < FIRST ? FIRST : FIRST + Math.floor((Date.now() - FIRST) / CYCLE) * CYCLE;
  setTimeout(function () { location.reload(); }, START + CYCLE - Date.now() + 3000); // nouveau cycle
  function realTimeOf(day) { return START + (day - 1) * STEP; }
  function now() { return new Date(V0 + (Date.now() - START) * SCALE); }

  try { cache = JSON.parse(localStorage.getItem('m2f-demo-cache') || '{}') || {}; } catch (e) { cache = {}; }
  function load() {
    var p = data ? Promise.resolve(data) : fetch('data/demo-scelles.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { data = j; return j; });
    return p.then(function (j) {
      var byT = {}; j.slots.forEach(function (s) { byT[s.t] = s; });
      var errors = 0;
      var jobs = [];
      for (var d = 1; d <= 24; d++) (function (day) {
        var s = byT[realTimeOf(day)];
        if (!s || T.timeOf(s.round) > Date.now()) return;
        var job = cache[s.round] ? Promise.resolve(cache[s.round]) : T.decrypt(s.ciphertext).then(function (txt) {
          var r = JSON.parse(txt); cache[s.round] = r;
          try { localStorage.setItem('m2f-demo-cache', JSON.stringify(cache)); } catch (e) {}
          return r;
        });
        jobs.push(job.then(function (r) { return { schema: 2, demo: true, date: A.ds(day), day: day, winners: r.winners }; }, function () { errors++; return null; }));
      })(d);
      return Promise.all(jobs).then(function (l) { var out = l.filter(Boolean); out.unlockErrors = errors; return out; });
    });
  }

  var app = A.start({
    photoBase: '../photos/',
    now: now,
    timeScale: SCALE,
    seenKey: 'm2f-demo-vus-' + START,
    whenText: function (day) {
      var t = realTimeOf(day), same = A.paris(new Date(t)).date === A.paris(new Date()).date;
      return 'à ' + fmtTime(t, !same);
    },
    loadDraws: load
  });

  // ---- Bandeau démo ----
  document.querySelector('#demo-bar .demo-info').textContent =
    'VERSION DÉMO · même calendrier pour tous · 1 case toutes les 10 min · case 1 ' + 'à ' + fmtTime(START, true);
})();
