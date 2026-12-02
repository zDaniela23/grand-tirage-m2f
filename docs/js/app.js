/* LE GRAND TIRAGE DE NOËL DE DU PÔLE M2F — interface publique (lecture seule).
 * Ce fichier n'effectue AUCUN tirage : il affiche uniquement les résultats
 * enregistrés côté serveur (data/draws.json). */
(function (root) {
  'use strict';
  var TZ = 'Europe/Paris', YEAR = 2026, MONTH = 12, FIRST = 1, LAST = 24, HOUR = 13, MINUTE = 0, HHMM = '13 h', JEROME = 'ludovic-gourdy'; // JEROME = la personne qui a droit au show FUT
  var FX = function () { return root.AQM_FX; };
  var SND = function () { return root.AQM_SOUND; };

  // ---------- Utilitaires ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ds(day) { return YEAR + '-' + pad(MONTH) + '-' + pad(day); }
  var fmtParts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  function paris(d) {
    var o = {};
    fmtParts.formatToParts(d).forEach(function (p) { if (p.type !== 'literal') o[p.type] = +p.value; });
    o.date = o.year + '-' + pad(o.month) + '-' + pad(o.day);
    return o;
  }
  function offsetMin(d) {
    var p = paris(d), t = d.getTime();
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - (t - (t % 1000))) / 60000);
  }
  function wallToUtc(y, m, d, h, mi) {
    var wall = Date.UTC(y, m - 1, d, h, mi || 0), g = wall;
    for (var i = 0; i < 3; i++) g = wall - offsetMin(new Date(g)) * 60000;
    return new Date(g);
  }
  function scheduled(day) { return wallToUtc(YEAR, MONTH, day, HOUR, MINUTE); }
  var longFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  function longDate(day) {
    var s = longFmt.format(new Date(Date.UTC(YEAR, MONTH - 1, day, 12)));
    return s.replace(/^(\S+) 1 /, '$1 1er ');
  }
  function timeParis(iso) {
    return new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(iso));
  }
  function dateParis(iso) {
    return new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, day: 'numeric', month: 'long' }).format(new Date(iso));
  }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function wait(ms, run) {
    return new Promise(function (res, rej) {
      setTimeout(function () { run && run.cancelled ? rej('cancel') : res(); }, ms);
    });
  }
  function initials(name) { return name.split(/[-\s]/).map(function (s) { return s.charAt(0); }).join('').slice(0, 2).toUpperCase(); }

  // Icônes des cases (SVG maison)
  var ICONS = {
    star: '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/>',
    gift: '<path d="M3 9h18v4H3zM5 13h14v8H5z"/><path d="M12 9v12" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    bauble: '<circle cx="12" cy="14" r="7"/><rect x="10" y="4" width="4" height="3" rx="1"/><path d="M6 13c3 2 9 2 12 0" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>',
    tree: '<path d="M12 2l5 6h-2.5l4 5h-3l4.5 6H4l4.5-6h-3l4-5H7z"/><rect x="10.5" y="19" width="3" height="3"/>',
    flake: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5L12 6l3-2.5M9 20.5L12 18l3 2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    bell: '<path d="M12 3a6 6 0 0 0-6 6v4l-2 4h16l-2-4V9a6 6 0 0 0-6-6z"/><circle cx="12" cy="19.5" r="2"/>',
    candle: '<rect x="9" y="9" width="6" height="12" rx="1"/><path d="M12 2c2 2.5 2 4.5 0 6-2-1.5-2-3.5 0-6z"/>',
    sock: '<path d="M8 2h7v9l3 3a4 4 0 0 1-5.7 5.7L8 15.4z"/><rect x="8" y="2" width="7" height="3" fill="rgba(255,255,255,.55)"/>'
  };
  var ICON_ORDER = ['star', 'gift', 'bauble', 'tree', 'bell', 'flake', 'candle', 'sock'];
  function icon(name, cls) { return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + ICONS[name] + '</svg>'; }
  var LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/></svg>';

  // ---------- Les 3 calendriers (numéro du tirage → marque) ----------
  // slot = colonne à l'écran : Lindt à gauche, Ferrero au centre (surélevé), Kinder à droite.
  var CALS = {
    1: { name: 'Kinder', aura: '#6fa8e8', ring: 'rgba(111,168,232,.28)', glow: 22, img: 'cal-kinder.webp', slot: 3 },
    2: { name: 'Lindt', aura: '#d9454f', ring: 'rgba(217,69,79,.32)', glow: 30, img: 'cal-lindt.webp', slot: 1 },
    3: { name: 'Ferrero', aura: '#e6c06a', ring: 'rgba(230,192,106,.38)', glow: 44, img: 'cal-ferrero.webp', slot: 2 }
  };
  function cal(n) { return CALS[n] || CALS[1]; }
  function aura(el, c) { el.style.setProperty('--aura', c.aura); el.style.setProperty('--ring', c.ring); el.style.setProperty('--glow', c.glow + 'px'); el.classList.add('ph-aura'); return el; }
  function calTag(c, cls) { return h('span', { class: 'cal-tag ' + (cls || ''), style: 'color:' + c.aura, text: c.name }); }

  // ---------- Photos ----------
  var EXT = ['jpg', 'jpeg', 'png', 'webp'], PHOTO_EXT = {}; // mémorise l'extension trouvée pour chaque photo
  function photo(p, cls, base) {
    var wrap = h('span', { class: 'ph ' + (cls || '') + (p.id === JEROME ? ' ph-champion' : '') });
    var mono = h('span', { class: 'ph-mono', text: p.initials || initials(p.name), 'aria-hidden': 'true' });
    // Pas de photo prévue : rond à initiales directement (aucune requête réseau inutile).
    if (!p.photo) { wrap.classList.add('ph-missing', 'ph-initials'); wrap.appendChild(mono); return wrap; }
    var img = h('img', { alt: p.name, loading: 'lazy', decoding: 'async' });
    var known = PHOTO_EXT[p.id], i = known != null ? known : 0;
    if (known === -1) { wrap.classList.add('ph-missing'); wrap.appendChild(mono); return wrap; }
    img.onerror = function () { i++; if (known == null && i < EXT.length) img.src = base + p.id + '.' + EXT[i]; else { PHOTO_EXT[p.id] = -1; img.remove(); wrap.classList.add('ph-missing'); } };
    img.onload = function () { PHOTO_EXT[p.id] = i; wrap.classList.add('ph-loaded'); };
    img.src = base + p.photo;
    wrap.appendChild(mono); wrap.appendChild(img);
    return wrap;
  }

  // ---------- Application ----------
  function App(opts) {
    this.scale = opts.timeScale || 1; // > 1 en version démo (temps accéléré)
    this.opts = opts;
    this.now = opts.now || function () { return new Date(); };
    this.base = opts.photoBase || 'photos/';
    this.imgBase = opts.imgBase || this.base.replace(/photos\/$/, 'img/');
    this.people = root.AQM_PARTICIPANTS;
    this.byId = {};
    var self = this;
    this.people.forEach(function (p) { self.byId[p.id] = p; });
    this.draws = {};
    this.loaded = false;
    this.seenKey = opts.seenKey || 'm2f-journees-vues';
    this.seen = {};
    try { this.seen = JSON.parse(root.localStorage.getItem(this.seenKey) || '{}') || {}; } catch (e) { this.seen = {}; }
  }

  App.prototype.when = function (day) { return this.opts.whenText ? this.opts.whenText(day) : 'le ' + longDate(day) + ' à ' + HHMM; };
  App.prototype.person = function (id) { return this.byId[id] || { id: id, name: id }; };

  App.prototype.load = function () {
    var self = this;
    return Promise.resolve(this.opts.loadDraws()).then(function (list) {
      var map = {};
      (list || []).forEach(function (d) { if (d && d.date && d.winners && d.winners.length === 3) map[d.date] = d; });
      var prev = Object.keys(self.draws).length;
      if (root.AQM_SEAL_RESET && self.seenKey === 'm2f-journees-vues') { root.AQM_SEAL_RESET = false; self.seen = {}; }
      self.draws = map; self.loaded = true; self.error = null; self.unlockIssue = !!(list && list.unlockErrors);
      self.render();
      return Object.keys(map).length !== prev;
    }).catch(function (e) {
      self.error = e; self.render();
    });
  };

  App.prototype.stateOf = function (day) {
    var now = this.now(), today = paris(now).date, d = ds(day), draw = this.draws[d];
    if (draw && d <= today) return { s: 'open', draw: draw };
    if (d === today) return { s: now >= scheduled(day) ? 'drawing' : 'today' };
    if (d < today) return { s: 'pending' };
    return { s: 'locked' };
  };

  App.prototype.render = function () {
    this.renderStatus();
    this.renderGrid();
    this.renderHistory();
    this.renderStats();
    this.renderPeople();
  };

  App.prototype.renderStatus = function () {
    var box = document.getElementById('status'); if (!box) return;
    var now = this.now(), p = paris(now), msg, sub = '', target = null, label = '';
    var first = scheduled(FIRST), last = scheduled(LAST);
    if (this.error && !this.loaded && now >= first) { msg = 'Connexion aux résultats impossible'; sub = 'Vérifiez votre connexion, nouvel essai automatique…'; }
    else if (now < first) { msg = 'Ouverture du calendrier'; label = 'Premier tirage ' + this.when(FIRST); target = first; }
    else if (p.date > ds(LAST)) { msg = 'Le Grand Tirage 2026 est terminé !'; sub = 'Merci à tout le pôle M2F. Joyeuses fêtes ! 🎄'; }
    else {
      var today = p.day, st = this.stateOf(today);
      if (st.s === 'open') {
        msg = this.opts.whenText ? 'La case ' + today + ' est ouverte ! 🎁' : 'Le tirage du ' + longDate(today) + ' est ouvert ! 🎁';
        if (today < LAST) { target = scheduled(today + 1); label = this.opts.whenText ? 'Prochaine case ' + this.when(today + 1) : 'Prochain tirage demain à ' + HHMM; }
        else sub = 'C\'était le dernier tirage !';
      } else if (st.s === 'drawing') { msg = 'Ouverture du tirage du jour…'; sub = this.unlockIssue ? 'Connexion en cours, nouvel essai automatique dans quelques secondes.' : 'Le résultat arrive dans quelques secondes…'; }
      else { msg = this.opts.whenText ? 'Prochaine case' : 'Tirage du jour à ' + HHMM; label = this.opts.whenText ? 'Ouverture ' + this.when(today) : 'Aujourd\'hui, ' + longDate(today); target = scheduled(today); }
    }
    this.countTarget = target;
    box.innerHTML = '';
    box.appendChild(h('p', { class: 'status-main', text: msg }));
    if (target) {
      var cd = h('div', { class: 'countdown', role: 'timer', 'aria-live': 'off' });
      [['h', 'heures'], ['m', 'min'], ['s', 'sec']].forEach(function (u) {
        cd.appendChild(h('div', { class: 'cd-box' }, [h('span', { class: 'cd-num', 'data-u': u[0], text: '00' }), h('span', { class: 'cd-lbl', text: u[1] })]));
      });
      box.appendChild(cd);
      if (label) box.appendChild(h('p', { class: 'status-sub', text: label }));
      this.tickCountdown();
    } else if (sub) box.appendChild(h('p', { class: 'status-sub', text: sub }));
  };

  // Mise à jour du décompte chaque seconde (sans redessiner la page)
  App.prototype.tickCountdown = function () {
    if (!this.countTarget) return;
    var s = Math.max(0, Math.floor((this.countTarget - this.now()) / 1000 / this.scale));
    var v = { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }; // heures totales (ex. 47 h 26 min 10 s)
    [].forEach.call(document.querySelectorAll('.cd-num'), function (n) {
      var t = pad(v[n.getAttribute('data-u')]);
      if (n.textContent !== t) { n.textContent = t; n.classList.remove('flip'); void n.offsetWidth; n.classList.add('flip'); }
    });
    if (s === 0 && !this._zero) { this._zero = true; var self = this; setTimeout(function () { self._zero = false; self.load(); }, 1500); }
  };

  var STAR4 = 'polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)';
  App.prototype.renderGrid = function () {
    var grid = document.getElementById('grid'); if (!grid) return;
    var self = this;
    grid.innerHTML = '';
    for (var day = FIRST; day <= LAST; day++) (function (day) {
      var cols = root.innerWidth >= 900 ? 6 : root.innerWidth < 360 ? 3 : 4;
      var st = self.stateOf(day), row = cols % 2 ? 0 : Math.floor((day - 1) / cols); // damier or / nuit
      var labels = { open: 'Voir les gagnants', today: 'Ouverture à ' + HHMM, drawing: 'Ouverture…', pending: 'Ouverture…', locked: 'Verrouillée' };
      var kind = st.s === 'open' ? 'open' : st.s === 'locked' ? 'locked' : 'today';
      var cell = h('button', { class: 'case case-' + kind + (kind === 'locked' ? ((day + row) % 2 === 0 ? ' tone-gold' : ' tone-night') : ''), type: 'button', 'aria-label': 'Jour ' + day + ' — ' + longDate(day) + ' — ' + labels[st.s] });
      var inner = h('span', { class: 'case-inner' });
      if (kind === 'open') {
        var fresh = !self.isSeen(st.draw.date);
        if (fresh) cell.classList.add('case-new');
        inner.appendChild(h('span', { class: 'co-frame', 'aria-hidden': 'true' }));
        inner.appendChild(h('span', { class: 'co-arc', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]));
        inner.appendChild(h('span', { class: 'co-star a', 'aria-hidden': 'true' }));
        inner.appendChild(h('span', { class: 'co-star b', 'aria-hidden': 'true' }));
        inner.appendChild(h('span', { class: 'case-num', text: String(day) }));
        if (fresh) inner.appendChild(h('span', { class: 'case-lbl', text: 'À ouvrir !' }));
        else { // case déjà découverte (ou jour passé) : les 3 gagnants
          cell.classList.add('has-faces');
          var faces = h('span', { class: 'case-faces' });
          st.draw.winners.slice().sort(function (a, b) { return cal(a.calendar).slot - cal(b.calendar).slot; }).forEach(function (w) {
            var wp = self.person(w.participantId); faces.appendChild(laurel(aura(photo(wp, 'ph-xs', self.base), cal(w.calendar)), wp, 'laurel-xs'));
          });
          inner.appendChild(faces);
        }
      } else {
        inner.appendChild(h('span', { class: 'case-ribbon', 'aria-hidden': 'true' }));
        inner.appendChild(h('span', { class: 'case-medal' }, [h('span', { class: 'case-num', text: String(day) })]));
        if (kind === 'today') {
          var pill = st.s === 'today' ? (self.opts.whenText ? self.when(day).replace(/^à /, '') : HHMM) : '…';
          inner.appendChild(h('span', { class: 'case-pill' }, [h('span', { text: pill })]));
        }
      }
      inner.appendChild(h('span', { class: 'case-shine', 'aria-hidden': 'true' }));
      cell.appendChild(inner);
      cell.addEventListener('click', function () {
        if (st.s === 'open') self.reveal(st.draw);
        else {
          cell.classList.remove('nope'); void cell.offsetWidth; cell.classList.add('nope');
          self.toast(st.s === 'locked' ? 'Patience ! Cette case s\'ouvrira ' + self.when(day) + '.' : st.s === 'today' ? (self.opts.whenText ? 'Ouverture ' + self.when(day) + '.' : 'Le résultat s\'ouvre à ' + HHMM + ' précises, heure de Paris.') : 'Ouverture en cours, encore quelques secondes…');
        }
      });
      grid.appendChild(cell);
    })(day);
  };

  // Journées déjà ouvertes par ce visiteur : on ne dévoile rien avant l'animation.
  // Jours passés : toujours affichés, sauf les jours « de rattrapage » (opts.catchUp),
  // qui restent « À ouvrir ! » tant que la personne ne les a pas ouverts sur cet appareil.
  App.prototype.isSeen = function (date) {
    if (this.seen[date]) return true;
    if ((this.opts.catchUp || []).indexOf(date) >= 0) return false;
    return date < paris(this.now()).date;
  };
  App.prototype.markSeen = function (date) {
    if (this.seen[date]) return;
    this.seen[date] = 1;
    try { root.localStorage.setItem(this.seenKey, JSON.stringify(this.seen)); } catch (e) {}
  };
  App.prototype.sortedDraws = function () {
    var self = this;
    return Object.keys(this.draws).sort().filter(function (d) { return d <= paris(self.now()).date; }).map(function (d) { return self.draws[d]; });
  };

  App.prototype.renderHistory = function () {
    var box = document.getElementById('history'); if (!box) return;
    var self = this, list = this.sortedDraws().reverse();
    box.innerHTML = '';
    if (!list.length) { box.appendChild(h('p', { class: 'empty', text: 'Aucun tirage pour le moment. Rendez-vous le 1er décembre à ' + HHMM + ' !' })); return; }
    list.forEach(function (d) {
      var card = h('article', { class: 'hist-card' });
      card.appendChild(h('header', {}, [
        h('span', { class: 'hist-day', text: String(d.day) }),
        h('div', {}, [h('h3', { text: longDate(d.day) })]),
        h('button', { class: 'btn btn-sm ' + (self.isSeen(d.date) ? 'btn-ghost' : 'btn-gold'), type: 'button', text: self.isSeen(d.date) ? 'Revoir' : 'Ouvrir', onclick: function () { self.reveal(d); } })
      ]));
      if (!self.isSeen(d.date)) {
        card.classList.add('hist-new');
        card.appendChild(h('p', { class: 'hist-secret', text: 'Résultat à découvrir : ouvrez la case pour voir les gagnants !' }));
        box.appendChild(card);
        return;
      }
      var row = h('ol', { class: 'hist-winners' });
      d.winners.slice().sort(function (a, b) { return cal(a.calendar).slot - cal(b.calendar).slot; }).forEach(function (w) {
        var p = self.person(w.participantId);
        var c = cal(w.calendar);
        row.appendChild(h('li', { class: p.id === JEROME ? 'is-champion' : '' }, [laurel(aura(photo(p, 'ph-md', self.base), c), p, 'laurel-md'), h('strong', { text: p.name }), calTag(c)]));
      });
      card.appendChild(row);
      box.appendChild(card);
    });
  };

  App.prototype.renderStats = function () {
    var box = document.getElementById('stats'); if (!box) return;
    var self = this, all = this.sortedDraws(), count = {}, days = {};
    var draws = all.filter(function (d) { return self.isSeen(d.date); }), hidden = all.length - draws.length;
    this.people.forEach(function (p) { count[p.id] = 0; days[p.id] = []; });
    draws.forEach(function (d) { d.winners.forEach(function (w) { if (count[w.participantId] != null) { count[w.participantId]++; days[w.participantId].push(d.day); } }); });
    var max = Math.max.apply(null, Object.keys(count).map(function (k) { return count[k]; }).concat([1]));
    var rows = this.people.slice().sort(function (a, b) { return count[b.id] - count[a.id] || a.name.localeCompare(b.name, 'fr'); });
    box.innerHTML = '';
    box.appendChild(h('p', { class: 'stats-intro', text: draws.length + ' tirage' + (draws.length > 1 ? 's' : '') + ' · ' + draws.length * 3 + ' chocolat' + (draws.length > 1 ? 's' : '') + ' remporté' + (draws.length > 1 ? 's' : '') + '. Statistiques purement informatives : chaque tirage est indépendant.' + (hidden ? ' (' + hidden + ' journée' + (hidden > 1 ? 's' : '') + ' pas encore ouverte' + (hidden > 1 ? 's' : '') + ', non comptée' + (hidden > 1 ? 's' : '') + ' pour ne rien dévoiler.)' : '') }));
    var list = h('ol', { class: 'stats-list' }), rank = 0, prev = -1;
    rows.forEach(function (p, i) {
      if (count[p.id] !== prev) { rank = i + 1; prev = count[p.id]; }
      var bar = h('span', { class: 'stat-bar' }, [h('span', { class: 'stat-fill', style: 'width:' + (count[p.id] / max * 100) + '%' })]);
      list.appendChild(h('li', { class: 'stat-row' + (p.id === JEROME ? ' is-champion' : '') }, [
        h('span', { class: 'stat-rank', text: count[p.id] ? String(rank) : '–' }),
        photo(p, 'ph-sm', self.base),
        h('span', { class: 'stat-name' }, [h('strong', { text: p.name }), h('small', { text: days[p.id].length ? 'Jour' + (days[p.id].length > 1 ? 's ' : ' ') + days[p.id].join(', ') : 'Pas encore tiré·e au sort' })]),
        bar,
        h('span', { class: 'stat-count', text: String(count[p.id]) })
      ]));
    });
    box.appendChild(list);
  };

  // Couronne de laurier dorée + brins de sapin (dessin généré) pour la responsable d'équipe
  var WREATH_N = 0;
  function wreathSVG() {
    var u = 'w' + (WREATH_N++) + '_';
    var c = 100, r = 86, leaves = '', i, a, x, y, deg;
    for (var side = -1; side <= 1; side += 2) {
      for (i = 0; i < 11; i++) {
        a = (Math.PI / 2) + side * (0.42 + i * 0.205);           // de bas en haut, de chaque côté
        x = c + r * Math.cos(a); y = c + r * Math.sin(a);
        deg = a * 180 / Math.PI + (side > 0 ? 90 : -90) + side * 35;
        var sz = 1 - i * 0.035;
        leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (5.2 * sz).toFixed(1) + '" ry="' + (11 * sz).toFixed(1) + '" transform="rotate(' + deg.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="url(#' + u + 'lw' + (i % 2) + ')"/>';
        // second rang (feuilles intérieures)
        a += side * 0.1; x = c + (r - 11) * Math.cos(a); y = c + (r - 11) * Math.sin(a);
        leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (4 * sz).toFixed(1) + '" ry="' + (8.5 * sz).toFixed(1) + '" transform="rotate(' + (deg - side * 70).toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="url(#' + u + 'lw' + ((i + 1) % 2) + ')"/>';
      }
    }
    var fir = '';                                                  // brins de sapin en bas, croisés
    for (var k = -1; k <= 1; k += 2) {
      var bx = c + k * 10, by = c + r + 4;
      fir += '<path d="M' + bx + ' ' + by + ' l' + (k * 26) + ' 8" stroke="#b98f45" stroke-width="2" fill="none" stroke-linecap="round"/>';
      for (var n = 1; n <= 5; n++) {
        var px = bx + k * 26 * n / 6, py = by + 8 * n / 6;
        fir += '<path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + ' l' + (k * 5) + ' -7 M' + px.toFixed(1) + ' ' + py.toFixed(1) + ' l' + (k * 7) + ' 5" stroke="#d9b872" stroke-width="1.6" stroke-linecap="round"/>';
      }
    }
    return '<svg class="lead-wreath" viewBox="0 0 200 215" aria-hidden="true"><defs>' +
      '<linearGradient id="' + u + 'lw0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".55" stop-color="#d9b872"/><stop offset="1" stop-color="#9a7535"/></linearGradient>' +
      '<linearGradient id="' + u + 'lw1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0dca8"/><stop offset=".6" stop-color="#c9a45c"/><stop offset="1" stop-color="#7a5a22"/></linearGradient></defs>' +
      leaves + fir +
      '<circle cx="' + c + '" cy="' + (c + r + 3) + '" r="5" fill="#e6c06a" stroke="#9a7535" stroke-width="1"/>' +
      '<path d="M100 3l3 7 7.5.6-5.7 5 1.8 7.4L100 19l-6.6 4 1.8-7.4-5.7-5 7.5-.6z" fill="#fff6d8" stroke="#9a7535" stroke-width="1"/></svg>';
  }

  var LEAD = 'ludovic-gourdy'; // responsable du pôle : en tête de l'équipe, avec le laurier
  function laurel(el, p, cls) {
    if (!p || p.id !== LEAD) return el;
    return h('span', { class: 'laurel ' + (cls || '') }, [h('span', { class: 'laurel-w', html: wreathSVG() }), el]);
  }
  App.prototype.renderPeople = function () {
    var box = document.getElementById('people'); if (!box || box.childNodes.length) return;
    var self = this;
    function fig(p, cls) { return h('figure', { class: 'person' + (p.id === JEROME ? ' is-champion' : '') + (cls ? ' ' + cls : '') }, [photo(p, 'ph-lg', self.base), h('figcaption', { text: p.name })]); }
    var lead = this.byId[LEAD];
    var others = this.people.filter(function (p) { return p.id !== LEAD; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'fr', { numeric: true }); });
    if (lead) {
      var lf = fig(lead, 'person-lead');
      lf.insertBefore(h('div', { class: 'lead-frame' }, [h('span', { html: wreathSVG() }), lf.firstChild]), lf.firstChild);
      box.appendChild(h('div', { class: 'team-lead' }, [lf]));
    }
    for (var i = 0; i < others.length; i += 5) box.appendChild(h('div', { class: 'team-row' }, others.slice(i, i + 5).map(function (p) { return fig(p); })));
  };

  App.prototype.toast = function (msg) {
    var t = document.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(function () { t.classList.remove('show'); }, 3200);
  };

  // ---------- Révélation (animation, lecture seule) ----------
  App.prototype.reveal = function (draw) {
    var self = this;
    this.closeReveal();
    var run = { cancelled: false };
    this.run = run;
    var ov = h('div', { class: 'reveal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Gagnants du ' + longDate(draw.day) });
    ov.appendChild(h('div', { class: 'reveal-bg', 'aria-hidden': 'true' }, [h('div', { class: 'reveal-glow' }), h('div', { class: 'reveal-snow' }), h('div', { class: 'reveal-lights' })]));
    var stage = h('div', { class: 'reveal-stage' });
    stage.appendChild(h('p', { class: 'reveal-kicker', text: 'Jour ' + draw.day }));
    stage.appendChild(h('h2', { class: 'reveal-title', text: longDate(draw.day) }));
    var giftsRow = h('div', { class: 'gifts' });
    var gifts = draw.winners.slice().sort(function (a, b) { return a.calendar - b.calendar; }).map(function (w, i) {
      var p = self.person(w.participantId);
      var c = cal(w.calendar);
      var g = h('div', { class: 'gift gift-' + i + ' slot-' + c.slot + (p.id === JEROME ? ' gift-champion' : ''), style: 'grid-column:' + c.slot }, [
        h('div', { class: 'gift-box', 'aria-hidden': 'true' }, [
          h('span', { class: 'gift-lid' }, [h('span', { class: 'gift-bow' }, [h('i'), h('i')])]),
          h('span', { class: 'gift-body' }),
          h('span', { class: 'gift-ribbon' })
        ]),
        h('div', { class: 'gift-light', 'aria-hidden': 'true' }),
        h('div', { class: 'winner' }, [
          laurel(aura(photo(p, 'ph-win', self.base), c), p, 'laurel-win'),
          h('strong', { class: 'winner-name', text: p.name }),
          h('span', { class: 'winner-calimg', style: '--ring:' + c.ring }, [h('img', { src: self.imgBase + c.img, alt: 'Calendrier ' + c.name, decoding: 'async' })]),
          calTag(c, 'winner-cal')
        ]),
        h('span', { class: 'gift-label', style: 'color:' + c.aura, text: c.name })
      ]);
      giftsRow.appendChild(g);
      return { el: g, p: p, w: w };
    });
    stage.appendChild(giftsRow);
    var actions = h('div', { class: 'reveal-actions' }, [
      h('button', { class: 'btn btn-gold', type: 'button', text: '↻ Rejouer', onclick: function () { self.reveal(draw); } }),
      h('button', { class: 'btn btn-ghost', type: 'button', text: 'Fermer', onclick: function () { self.closeReveal(); } })
    ]);
    stage.appendChild(actions);
    ov.appendChild(stage);
    ov.appendChild(h('button', { class: 'reveal-close', type: 'button', 'aria-label': 'Fermer', html: '&times;', onclick: function () { self.closeReveal(); } }));
    document.body.appendChild(ov);
    document.body.classList.add('no-scroll');
    this.ov = ov; this.ovDate = draw.date;
    this._key = function (e) { if (e.key === 'Escape' && ov.classList.contains('done')) self.closeReveal(); }; // pas de sortie avant la fin
    document.addEventListener('keydown', this._key);
    requestAnimationFrame(function () { ov.classList.add('in'); });
    snow(ov.querySelector('.reveal-snow'), FX() && FX().lite ? 10 : 24);

    var seq = wait(700, run).then(function () { SND() && SND().chime(); });
    gifts.forEach(function (g, i) {
      var star = g.p.id === JEROME;
      function openGift() {
        g.el.classList.remove('shake', 'mystery'); g.el.classList.add('open');
        SND() && SND().pop();
        var r = g.el.getBoundingClientRect();
        FX().confetti({ x: r.left + r.width / 2, y: r.top + r.height * 0.4, count: g.w.calendar === 3 ? 110 : 70, power: 11, spread: 1.6, palette: star || g.w.calendar === 3 ? 'or' : 'noel' });
        FX().ring && FX().ring(r.left + r.width / 2, r.top + r.height * 0.35, cal(g.w.calendar).aura);
        FX().sparkle(r.left + r.width / 2, r.top + r.height * 0.35, { count: 30 });
        return wait(1250, run);
      }
      seq = seq.then(function () { g.el.classList.add('shake'); SND() && SND().shake(); return wait(560, run); });
      if (star) {
        // Le cadeau reste FERMÉ : rien ne trahit le gagnant avant la cinématique.
        seq = seq.then(function () { g.el.classList.remove('shake'); g.el.classList.add('mystery'); return wait(450, run); })
          .then(function () { return self.jeromeShow(g.p, g.w.calendar, run, draw.day); })
          .then(openGift);
      } else seq = seq.then(openGift);
    });
    seq.then(function () {
      self.markSeen(draw.date); self.render();
      FX().rain({ count: 100 });
      ov.classList.add('done');
      SND() && SND().chime();
    }).catch(function () {});
  };

  App.prototype.closeReveal = function () {
    if (this.run) this.run.cancelled = true;
    if (this.ov && this.ovDate && !this.seen[this.ovDate]) { this.markSeen(this.ovDate); this.render(); }
    var js = document.querySelector('.jerome-show'); if (js) js.remove();
    if (this.ov) { this.ov.remove(); this.ov = null; }
    if (this._key) document.removeEventListener('keydown', this._key);
    document.body.classList.remove('no-scroll', 'quake');
    FX() && FX().stop();
  };

  // ---------- ⭐ Show exceptionnel de Jérôme (affichage uniquement) ----------
  var MESSAGES = ['LE GRAND CHAMPION DU JOUR !!!', 'INCROYABLE ! UNE LÉGENDE EST NÉE !', 'LE STADE EST EN FUSION !!!', 'QUELLE FINALE ! QUEL JOUEUR !', 'LE PUBLIC EST DEBOUT !!!'];

  // Écusson M2F tout or (dessin original)
  var CREST = '<svg viewBox="0 0 60 70" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c0"/><stop offset=".45" stop-color="#d9a531"/><stop offset="1" stop-color="#8a5a12"/></linearGradient></defs>' +
    '<path d="M30 2 56 10v24c0 17-11 28-26 34C15 62 4 51 4 34V10z" fill="url(#cg)" stroke="#5b3a0a" stroke-width="2.5"/>' +
    '<path d="M30 12l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#5b3a0a"/>' +
    '<text x="30" y="50" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="15" fill="#4a2e05" letter-spacing="1">M2F</text></svg>';
  // Branche de houx dorée (dessin original)
  var HOLLY = '<svg viewBox="0 0 64 40" aria-hidden="true"><g fill="#7a4d0c" opacity=".85">' +
    '<path d="M30 22c-6-10-18-12-26-8 4 1 4 5 8 5-3 2-2 5-6 7 8 3 18 1 24-4z"/><path d="M34 22c6-10 18-12 26-8-4 1-4 5-8 5 3 2 2 5 6 7-8 3-18 1-24-4z"/></g>' +
    '<g fill="#fff2b8" stroke="#7a4d0c" stroke-width="1.2"><circle cx="28" cy="25" r="4.2"/><circle cx="36" cy="25" r="4.2"/><circle cx="32" cy="31" r="4.2"/></g></svg>';
  var STAR_TOP = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2l5 11.5 12.5 1.2-9.4 8.3 2.8 12.3L20 29l-10.9 6.3 2.8-12.3-9.4-8.3L15 13.5z" fill="#fff6cf" stroke="#8a5a12" stroke-width="1.6"/></svg>';
  // Caractéristiques de la carte de Ludovic (choisies par Danielle)
  var STATS_L = [['94', 'AGENDA'], ['97', 'VISION'], ['68', 'DÉLÉGATION']], STATS_R = [['93', 'ARBITRAGE'], ['99', 'STRESS'], ['96', 'BARBECUE']], RATING = '95', RATING_LBL = 'LÉG';

  function cutout(p, base) {
    // Photo détourée du joueur ; à défaut, la photo normale.
    var wrap = h('div', { class: 'f-photo' }, [h('div', { class: 'f-halo', 'aria-hidden': 'true' })]);
    var img = h('img', { class: 'f-cutout', alt: p.name, decoding: 'async' });
    img.onerror = function () { img.remove(); wrap.appendChild(photo(p, 'ph-card', base)); };
    img.src = base + p.id + '-detoure.webp';
    wrap.appendChild(img);
    return wrap;
  }
  function statCol(list) {
    return h('div', { class: 'f-col' }, list.map(function (st) { return h('span', {}, [h('b', { text: st[0] }), st[1]]); }));
  }

  // Carte FUT « Nuit & feuille d'or » (316 × 470, mise à l'échelle selon l'écran)
  function futCard(p, calendar, day, base) {
    var layers = function (cls) { return h('div', { class: 'f-shape ' + cls }); };
    var front = h('div', { class: 'fut-face fut-front' }, [
      layers('f-l1'), layers('f-l2'), layers('f-l3'), layers('f-l4'),
      h('div', { class: 'f-shape f-in' }, [
        cutout(p, base),
        h('div', { class: 'f-rate' }, [h('span', { class: 'f-rate-n', text: RATING }), h('span', { class: 'f-rate-l', text: RATING_LBL })]),
        h('div', { class: 'f-band' }, [h('i', { class: 'f-bl' }), h('i', { class: 'f-dm' }), h('span', { text: p.name.split(' ')[0].toUpperCase() }), h('i', { class: 'f-dm' }), h('i', { class: 'f-bl' })]),
        h('div', { class: 'f-stats' }, [statCol(STATS_L), h('span', { class: 'f-sep', 'aria-hidden': 'true' }), statCol(STATS_R)]),
        h('div', { class: 'f-orn', 'aria-hidden': 'true' }, [h('i', { class: 'ln' }), h('i', { class: 's8' }), h('i', { class: 's13' }), h('i', { class: 's8' }), h('i', { class: 'ln' })]),
        h('span', { class: 'fut-shine', 'aria-hidden': 'true' })
      ])
    ]);
    var back = h('div', { class: 'fut-face fut-back', 'aria-hidden': 'true' }, [layers('f-l1'), layers('f-l2'), layers('f-l3'), layers('f-l4'), h('div', { class: 'f-shape f-in f-backin' }, [h('span', { html: CREST })])]);
    var wrap = h('div', { class: 'fut-wrap' }, [h('div', { class: 'fut-glow', 'aria-hidden': 'true' }), h('div', { class: 'fut-card', role: 'img', 'aria-label': 'Carte de ' + p.name + ', note ' + RATING + ' ' + RATING_LBL }, [front, back])]);
    var s = Math.min(1, (root.innerHeight * 0.56) / 470, (root.innerWidth * 0.84) / 316);
    return h('div', { class: 'fut-holder', style: 'width:' + Math.round(316 * s) + 'px;height:' + Math.round(470 * s) + 'px' }, [
      h('div', { class: 'fut-scale', style: 'transform:scale(' + s.toFixed(3) + ')' }, [wrap])
    ]);
  }

  App.prototype.jeromeShow = function (p, calendar, run, day) {
    var self = this;
    run = run || { cancelled: false };
    return new Promise(function (resolve) {
      var finished = false, timers = [], lite = FX() && FX().lite;
      function later(fn, ms) { timers.push(setTimeout(function () { if (!run.cancelled && !finished) fn(); }, ms)); }
      var show = h('div', { class: 'jerome-show', role: 'dialog', 'aria-label': p.name + ' a gagné !' });
      var beams = h('div', { class: 'js-beams', 'aria-hidden': 'true' }, [h('i', { class: 'b1' }), h('i', { class: 'b2' }), h('i', { class: 'b3' }), h('i', { class: 'b4' }), h('i', { class: 'b5' }), h('i', { class: 'b6' })]);
      var smoke = h('div', { class: 'js-smoke', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i'), h('i'), h('i'), h('i')]);
      var crowd = h('div', { class: 'js-crowd', 'aria-hidden': 'true' });
      var flashes = h('div', { class: 'js-flashes', 'aria-hidden': 'true' });
      for (var f = 0, nf = lite ? 10 : 36; f < nf; f++) flashes.appendChild(h('i', { style: 'left:' + (Math.random() * 100) + '%;top:' + (Math.random() * 100) + '%;animation-delay:' + (Math.random() * 3).toFixed(2) + 's' })); // effet visuel
      crowd.appendChild(flashes);
      // Phase 0 : le « pack » doré de Noël qui se charge d'énergie puis explose
      var pack = h('div', { class: 'js-pack', 'aria-hidden': 'true' }, [
        h('div', { class: 'js-pack-rays' }),
        h('div', { class: 'js-pack-card' }, [h('div', { class: 'fut-pattern' }), h('span', { class: 'js-pack-crest', html: CREST }), h('i', { class: 'c1' }), h('i', { class: 'c2' }), h('i', { class: 'c3' })]),
        h('p', { class: 'js-pack-text', text: 'UNE LÉGENDE ARRIVE…' })
      ]);
      var motoPre = new Image(); motoPre.src = self.imgBase + 'moto.webp'; // préchargée pendant le pack
      var clue = h('div', { class: 'js-clue', 'aria-hidden': 'true' }, [h('span', { class: 'js-clue-label' }), h('span', { class: 'js-clue-value' })]);
      var card = futCard(p, calendar, day, self.base);
      var name = h('h2', { class: 'js-name', text: p.name.split(' ')[0].toUpperCase() + ' !!!' });
      var content = h('div', { class: 'js-content' }, [clue, card]);
      var tick = p.name.split(' ')[0].toUpperCase() + ' ★ ' + RATING + ' ' + RATING_LBL + ' ★ CHAMPION DU JOUR ★ M2F ★ ';
      show.appendChild(h('div', { class: 'js-sky', 'aria-hidden': 'true' }));
      var jsnow = h('div', { class: 'js-snow', 'aria-hidden': 'true' });
      show.appendChild(beams); show.appendChild(smoke); show.appendChild(crowd); show.appendChild(jsnow);
      show.appendChild(h('div', { class: 'js-garland', 'aria-hidden': 'true' }));
      show.appendChild(pack); show.appendChild(content);
      show.appendChild(h('div', { class: 'js-whiteflash', 'aria-hidden': 'true' }));
      document.body.appendChild(show);

      function end() {
        if (finished) return; finished = true;
        timers.forEach(clearTimeout);
        show.classList.add('out');
        document.body.classList.remove('quake');
        setTimeout(function () { show.remove(); resolve(); }, 600);
      }

      function showClue(label, value, html, big, extra) {
        clue.querySelector('.js-clue-label').textContent = label;
        var v = clue.querySelector('.js-clue-value');
        if (html) v.innerHTML = html; else v.textContent = value;
        clue.className = 'js-clue' + (big ? ' big' : '') + (extra ? ' ' + extra : '');
        void clue.offsetWidth; clue.classList.add('on');
        SND() && SND().boom();
        FX().sparkle(root.innerWidth / 2, root.innerHeight * 0.45, { count: big ? 90 : 45, power: big ? 9 : 6 });
      }

      // ---- Phase 0 (0 → 3,4 s) : noir total, battements de cœur, le pack monte et se charge ----
      requestAnimationFrame(function () { show.classList.add('s0'); });
      SND() && (SND().boom(), SND().heartbeat(3.3));
      later(function () { show.classList.add('charge'); SND() && SND().rise(1.2); }, 2000);
      later(function () { // EXPLOSION DU PACK
        show.classList.add('burst');
        FX().explode(root.innerWidth / 2, root.innerHeight * 0.45, 'or');
        FX().confetti({ x: root.innerWidth / 2, y: root.innerHeight * 0.45, count: 160, power: 14, palette: 'or' });
      }, 3300);
      // ---- Phase 1 : le stade s'allume ----
      var T = 3400;
      later(function () { show.classList.add('s1'); SND() && SND().drumroll(4.6); }, T);
      later(function () { showClue('ÉQUIPE', '', CREST); }, T + 500);
      later(function () { showClue('MONTURE', '', '<img class="js-moto" src="' + self.imgBase + 'moto.webp" alt="">', false, 'moto'); }, T + 1600);
      later(function () { showClue('NOTE', RATING, null, true); }, T + 2700);
      later(function () { // ---- Phase 2 : LA CARTE ----
        clue.classList.remove('on');
        show.classList.add('s2');
        document.body.classList.add('quake');
        var W = root.innerWidth, H = root.innerHeight;
        FX().confetti({ x: 0, y: H, angle: -Math.PI / 3, spread: 0.7, power: H / 32, count: 180, palette: 'or' });
        FX().confetti({ x: W, y: H, angle: -2 * Math.PI / 3, spread: 0.7, power: H / 32, count: 180, palette: 'or' });
        FX().explode(W / 2, H * 0.35, 'or');
        FX().fireworks(5200); // chaque explosion a son petit « boum » (voir effects.js)
      }, T + 3900);
      later(function () { document.body.classList.remove('quake'); }, T + 4600);
      later(function () { show.classList.add('s3'); snow(jsnow, lite ? 10 : 22); FX().sparkle(root.innerWidth / 2, root.innerHeight * 0.4, { count: 90, power: 10 }); }, T + 4900);
      later(function () { FX().rain({ count: 140, palette: 'or' }); }, T + 5300);
      // Dernière seconde : la carte se fige, bien de face.
      later(function () { show.classList.add('freeze'); }, T + 7000);
      // Impossible de passer : la cinématique se termine toute seule (carte visible ~3 s).
      later(end, T + 8000);
    });
  };

  // ---------- Neige décorative ----------
  function snow(container, n) {
    if (!container || (FX() && FX().reduced)) return;
    for (var i = 0; i < n; i++) {
      // effet visuel uniquement
      var s = h('i', { style: 'left:' + (Math.random() * 100).toFixed(1) + '%;animation-duration:' + (8 + Math.random() * 10).toFixed(1) + 's;animation-delay:-' + (Math.random() * 15).toFixed(1) + 's;opacity:' + (0.25 + Math.random() * 0.55).toFixed(2) + ';transform:scale(' + (0.4 + Math.random() * 0.9).toFixed(2) + ')' }); // effet visuel
      container.appendChild(s);
    }
  }

  var SPK_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
  var SPK_ON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';

  // ---------- Onglets ----------
  function setupTabs() {
    var tabs = [].slice.call(document.querySelectorAll('.tab'));
    if (!tabs.length) return;
    function show(id, scroll) {
      if (!document.getElementById(id)) id = 'calendrier';
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-tab') === id;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('data-tab')).hidden = !on;
      });
      // Hors calendrier : titre seulement, sans phrase ni décompte.
      var only = id !== 'calendrier';
      document.body.classList.toggle('tab-only', only);
      if (only && scroll) { root.scrollTo(0, 0); return; }
      if (scroll) {
        var panel = document.getElementById(id);
        if (panel && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
      }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        var id = t.getAttribute('data-tab');
        try { history.replaceState(null, '', '#' + id); } catch (e) {}
        show(id, true);
      });
      t.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { var n = tabs[(i + k + tabs.length) % tabs.length]; n.click(); n.focus(); }
      });
    });
    show((location.hash || '#calendrier').slice(1), false);
    root.addEventListener('hashchange', function () { show(location.hash.slice(1), true); });
  }

  // ---------- Démarrage ----------
  function start(opts) {
    if (FX() && FX().lite) document.documentElement.classList.add('lite');
    var app = new App(opts);
    setupTabs();
    snow(document.querySelector('.page-snow'), FX() && FX().lite ? 12 : 36);
    var soundBtn = document.getElementById('sound');
    if (soundBtn && SND()) {
      var upd = function (on) { soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); soundBtn.querySelector('.lbl').textContent = on ? 'Son activé' : 'Activer le son'; soundBtn.querySelector('.ic').innerHTML = on ? SPK_ON : SPK_OFF; };
      SND().onChange(upd); upd(false);
      soundBtn.addEventListener('click', function () { SND().toggle(); });
    }
    app.render();
    app.load();
    // Rafraîchissement : statut chaque minute, résultats plus souvent autour de 13 h.
    setInterval(function () { app.tickCountdown(); }, 1000);
    setInterval(function () { app.renderStatus(); }, 30000);
    // Rafraîchissement : ouverture pile à 13 h (+ quelques secondes), nouvel essai rapide si besoin.
    (function poll() {
      var now = app.now(), p = paris(now), wait = 300000;
      if (p.year === YEAR && p.month === MONTH && p.day >= FIRST && p.day <= LAST) {
        var t = scheduled(p.day);
        if (now < t) wait = Math.min(wait, (t - now) / app.scale + 2500);
        else if (!app.draws[p.date]) wait = 12000;
        else if (p.day < LAST) wait = Math.min(wait, (scheduled(p.day + 1) - now) / app.scale + 2500);
      } else if (now < scheduled(FIRST)) wait = Math.min(wait, (scheduled(FIRST) - now) / app.scale + 2500);
      setTimeout(function () { app.load().then(poll, poll); }, Math.max(1000, wait));
    })();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) app.load(); });
    var lastCols = root.innerWidth >= 900 ? 6 : root.innerWidth < 360 ? 3 : 4;
    root.addEventListener('resize', function () { var c = root.innerWidth >= 900 ? 6 : root.innerWidth < 360 ? 3 : 4; if (c !== lastCols) { lastCols = c; app.renderGrid(); } });
    return app;
  }

  root.AQM = { start: start, longDate: longDate, paris: paris, scheduled: scheduled, wallToUtc: wallToUtc, ds: ds };
})(window);
