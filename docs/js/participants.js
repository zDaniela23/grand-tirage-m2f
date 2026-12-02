/*
 * LES PARTICIPANTS DU GRAND TIRAGE DE NOËL — PÔLE M2F
 * ----------------------------------------------------
 * Source unique utilisée à la fois par le site et par le robot de tirage.
 * Pour chaque personne : un identifiant (ne pas changer une fois les tirages scellés),
 * le prénom affiché et les initiales affichées dans le rond.
 * Ludovic Gourdy a une photo (photos/ludovic.jpg) ; les autres sont affichés avec leurs initiales.
 * Prénoms en double : l'initiale du nom est ajoutée (ex. « Louis B. »).
 */
(function (root) {
  'use strict';
  var PARTICIPANTS = [
    { id: 'danielle-alves-de-carvalho', name: 'Danielle', initials: 'DA' },
    { id: 'anas-bahlaoui', name: 'Anas', initials: 'AB' },
    { id: 'karl-patrick-barnes', name: 'Karl-Patrick', initials: 'KB' },
    { id: 'erwann-battarel', name: 'Erwann', initials: 'EB' },
    { id: 'louis-bechu', name: 'Louis B.', initials: 'LB' },
    { id: 'jordan-bonte', name: 'Jordan', initials: 'JB' },
    { id: 'anthony-bras', name: 'Anthony', initials: 'AB' },
    { id: 'loic-bronisz', name: 'Loïc', initials: 'LB' },
    { id: 'leila-chaib', name: 'Leila', initials: 'LC' },
    { id: 'naima-chennafi', name: 'Naima', initials: 'NC' },
    { id: 'florine-costes', name: 'Florine', initials: 'FC' },
    { id: 'manuel-de-la-cotera', name: 'Manuel', initials: 'MD' },
    { id: 'louis-delanoe', name: 'Louis D.', initials: 'LD' },
    { id: 'axel-desessard', name: 'Axel', initials: 'AD' },
    { id: 'valentin-doudard', name: 'Valentin', initials: 'VD' },
    { id: 'philip-dubois-herat', name: 'Philip', initials: 'PD' },
    { id: 'benjamin-dubuis-regal', name: 'Benjamin D.', initials: 'BD' },
    { id: 'camille-forgeot', name: 'Camille', initials: 'CF' },
    { id: 'radji-francillonne', name: 'Radji', initials: 'RF' },
    { id: 'sebastien-girard', name: 'Sébastien', initials: 'SG' },
    { id: 'julien-girodon', name: 'Julien', initials: 'JG' },
    { id: 'xavier-goeman', name: 'Xavier', initials: 'XG' },
    { id: 'ludovic-gourdy', name: 'Ludovic G.', initials: 'LG', photo: 'ludovic.jpg' },
    { id: 'benjamin-graff', name: 'Benjamin G.', initials: 'BG' },
    { id: 'jerome-guiboux', name: 'Jérôme', initials: 'JG' },
    { id: 'thomas-heurteur', name: 'Thomas H.', initials: 'TH' },
    { id: 'laure-jaillot', name: 'Laure', initials: 'LJ' },
    { id: 'ludovic-jaime', name: 'Ludovic J.', initials: 'LJ' },
    { id: 'sara-karim', name: 'Sara', initials: 'SK' },
    { id: 'ali-koudri', name: 'Ali', initials: 'AK' },
    { id: 'ludovic-kurpisz', name: 'Ludovic K.', initials: 'LK' },
    { id: 'calixte-leduc', name: 'Calixte', initials: 'CL' },
    { id: 'loris-lerussi', name: 'Loris', initials: 'LL' },
    { id: 'jean-liebaert', name: 'Jean', initials: 'JL' },
    { id: 'severin-mathieu', name: 'Séverin', initials: 'SM' },
    { id: 'sarra-missaoui', name: 'Sarra', initials: 'SM' },
    { id: 'mustafa-mohamed-abdalla', name: 'Mustafa', initials: 'MM' },
    { id: 'alexia-monbillard', name: 'Alexia', initials: 'AM' },
    { id: 'thibault-montigaud', name: 'Thibault', initials: 'TM' },
    { id: 'cecile-nussli', name: 'Cécile', initials: 'CN' },
    { id: 'fabrice-objois', name: 'Fabrice', initials: 'FO' },
    { id: 'yann-philibert', name: 'Yann', initials: 'YP' },
    { id: 'louis-popa', name: 'Louis P.', initials: 'LP' },
    { id: 'manon-porte', name: 'Manon', initials: 'MP' },
    { id: 'alexandre-potherat', name: 'Alexandre', initials: 'AP' },
    { id: 'elea-routeau', name: 'Eléa', initials: 'ER' },
    { id: 'nawfel-toko', name: 'Nawfel', initials: 'NT' },
    { id: 'thomas-veloso', name: 'Thomas V.', initials: 'TV' },
    { id: 'jean-baptiste-vivie', name: 'Jean-Baptiste', initials: 'JV' },
    { id: 'pierre-vojnovic', name: 'Pierre', initials: 'PV' }
  ];
  PARTICIPANTS.forEach(Object.freeze);
  Object.freeze(PARTICIPANTS);

  if (typeof module === 'object' && module.exports) {
    module.exports = PARTICIPANTS;
  } else {
    root.AQM_PARTICIPANTS = PARTICIPANTS;
  }
})(typeof self !== 'undefined' ? self : this);
