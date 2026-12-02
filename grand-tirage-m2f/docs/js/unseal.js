/* Ouverture des tirages scellés.
 * Les 24 résultats ont été tirés à l'avance puis chiffrés par « verrou temporel » (drand / tlock).
 * La clé de chaque journée n'existe pas encore : elle est publiée par le réseau public drand
 * (League of Entropy) le jour J à 13 h, heure de Paris. Avant, personne ne peut lire le résultat,
 * ni les visiteurs, ni l'organisatrice. Après, tout le monde obtient exactement le même contenu. */
(function (root) {
  'use strict';
  var KEY = 'm2f-tirages-ouverts', cache = {}, sealed = null;
  try { cache = JSON.parse(root.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cache = {}; }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} }

  function loadSealed(url) {
    if (sealed) return Promise.resolve(sealed);
    return fetch(url + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j.days || j.chain.hash !== root.AQMTlock.chain.hash) throw new Error('fichier scellé invalide');
      // Si le fichier scellé a été refait (nouveau tirage), on oublie tout ce qui avait été
      // ouvert avec l'ancien sur cet appareil : résultats en mémoire et cases déjà vues.
      if (cache.__sealedAt !== j.sealedAt) {
        cache = { __sealedAt: j.sealedAt }; save();
        try { root.localStorage.removeItem('m2f-journees-vues'); } catch (e) {}
        root.AQM_SEAL_RESET = true; // l'appli remet aussi à zéro les cases vues en mémoire
      }
      sealed = j; return j;
    });
  }

  root.AQM_UNSEAL = function (url) {
    return function () {
      return loadSealed(url || 'data/tirages-scelles.json').then(function (j) {
        var now = Date.now(), errors = 0;
        return Promise.all(j.days.map(function (d) {
          var c = cache[d.date];
          if (c && c.round === d.round) return c.record;
          if (root.AQMTlock.timeOf(d.round) > now) return null; // pas encore 13 h
          return root.AQMTlock.decrypt(d.ciphertext).then(function (txt) {
            var rec = JSON.parse(txt);
            if (rec.date !== d.date) throw new Error('date incohérente');
            cache[d.date] = { round: d.round, record: rec }; save();
            return rec;
          }).catch(function () { errors++; return null; });
        })).then(function (list) {
          var out = list.filter(Boolean);
          out.unlockErrors = errors;
          return out;
        });
      });
    };
  };
})(window);
