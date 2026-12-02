# 🎄 Le Grand Tirage de Noël du pôle M2F

> Direction artistique « Nuit & feuille d'or ». Les 3 calendriers : **n° 1 = Kinder**, **n° 2 = Lindt**, **n° 3 = Ferrero** (images dans `docs/img/`). À l'écran : Lindt à gauche, Ferrero au centre, Kinder à droite.

Un calendrier de l'Avent en ligne pour le pôle M2F. **Du 1er au 24 décembre 2026**, trois calendriers de l'Avent sont à gagner chaque jour parmi les **50 participants**. Le résultat du jour s'ouvre **à 13 h précises (heure de Paris)**, au même instant et à l'identique pour tout le monde, sur ordinateur comme sur téléphone, avec un simple lien ou un QR code.

Et quand **Ludovic** gagne… c'est la finale de Coupe du monde. 🏆🎆

---

## Sommaire

1. [Comment ça marche : des tirages faits à l'avance et scellés](#1-comment-ça-marche)
2. [Coût et limites](#2-coût-et-limites)
3. [Les participants (initiales)](#3-les-participants-initiales)
4. [Tester sur votre ordinateur](#4-tester-sur-votre-ordinateur)
5. [Mettre le site en ligne (pas à pas)](#5-mettre-le-site-en-ligne-pas-à-pas)
6. [Le QR code](#6-le-qr-code)
7. [Checklist finale avant le 1er décembre](#7-checklist-finale-avant-le-1er-décembre)
8. [Questions fréquentes](#8-questions-fréquentes)
9. [Organisation des fichiers](#9-organisation-des-fichiers)

---

## 1. Comment ça marche

### Les 24 tirages sont déjà faits… et personne ne peut les lire

Le 2 décembre 2026, les **24 tirages ont été effectués en une seule fois**, hors ligne, avec le générateur aléatoire cryptographique de Node.js (`crypto.randomInt`). Règle : **chacun des 50 gagne au moins un chocolat** sur les 24 jours. Les 72 places (24 × 3) sont réparties ainsi : une place pour chacun, et les 22 places restantes à 22 personnes tirées au sort (personne n'en gagne plus de 2). Le jour de chaque gain et le calendrier sont aléatoires : quelqu'un peut avoir déjà gagné 2 fois pendant qu'un autre attend encore son tour. Chaque jour : 3 personnes différentes. Aucun résultat n'a été affiché ni enregistré en clair.

Chaque résultat a ensuite été **scellé par un verrou temporel** (*time-lock encryption*) :

- Le résultat du 1er décembre est chiffré pour l'instant **1er décembre 2026, 13 h, heure de Paris**. Celui du 2 décembre pour le 2 décembre à 13 h, et ainsi de suite.
- La clé qui permet de l'ouvrir **n'existe encore nulle part**. Elle sera publiée à cet instant précis par **drand**, un réseau public de génération d'aléa. drand est exploité depuis 2019 par la *League of Entropy*, un consortium d'organisations indépendantes (dont Cloudflare, l'EPFL et Protocol Labs). Il publie une nouvelle clé toutes les 3 secondes.
- À 13 h, le navigateur de chaque visiteur récupère cette clé, **vérifie sa signature** (une fausse clé est rejetée), puis déchiffre le résultat du jour.

**Conséquences :**

| Garantie | Pourquoi |
|---|---|
| ⏰ Ouverture à 13 h pile, sans retard | Aucun robot à attendre : la clé est publiée à l'heure exacte. |
| 👀 Impossible de tricher ou de regarder en avance | Même en fouillant le code du site, on ne voit que des données chiffrées, y compris pour l'organisatrice. |
| 👥 Même résultat pour tout le monde | Il n'existe qu'un seul fichier scellé, identique pour tous. |
| 🧊 Résultats définitifs | Le fichier est créé une seule fois. Le script refuse de le refaire. |
| 💤 Aucune intervention, aucun serveur | Le site est 100 % statique : il n'y a rien à lancer chaque jour. |
| ⚖️ Tout le monde gagne | Chacun gagne 1 ou 2 chocolats ; qui gagne 2 fois, quel jour et quel calendrier : tout est tiré au hasard. |
| 🚫 Aucun visiteur ne peut agir | Le site ne possède aucune fonction d'écriture ni d'administration. |

> Cliquer sur une case ou sur « Rejouer » ne fait **que rejouer l'animation** du résultat déjà scellé.

---

## 2. Coût et limites

**Coût : 0 €.** Le site est hébergé gratuitement par GitHub Pages. GitHub Actions n'est plus utilisé : plus de tâche planifiée, donc plus de retard.

**Limites à connaître :**

1. **Le réseau drand doit être joignable** au moment de l'ouverture. Le site interroge 4 serveurs différents à tour de rôle. Si aucun ne répond, la case affiche « Ouverture… » et réessaie toute seule toutes les 12 secondes.
2. **L'horloge du téléphone ou de l'ordinateur compte.** Un appareil en retard de 2 minutes ouvrira la case 2 minutes plus tard. Une horloge en avance ne permet pas de tricher, car la clé n'existe pas encore.
3. **Le site a besoin d'Internet** (évidemment) et d'un navigateur récent : Chrome, Safari, Edge ou Firefox des 3 dernières années.
4. **Dépôt GitHub public** obligatoire pour la gratuité de Pages. Ce n'est pas un problème : les résultats y sont chiffrés.

---

## 3. Les participants (initiales)

La liste est dans **`docs/js/participants.js`**. Chaque personne a un identifiant, un prénom et des initiales :

```js
{ id: 'anas-bahlaoui', name: 'Anas', initials: 'AB' },
```

- La liste contient les **50 personnes du pôle M2F**. Seul **Ludovic Gourdy** a une photo (`docs/photos/ludovic.jpg`) ; les autres sont affichés avec leurs initiales.
- Prénoms en double : l'initiale du nom est ajoutée (Louis B., Louis D., Louis P., Ludovic G., Ludovic J., Ludovic K., Benjamin D., Benjamin G., Thomas H., Thomas V.).
- ⚠️ Ne changez plus les identifiants (`id`) : les tirages scellés s'y réfèrent. On peut corriger un prénom affiché ou des initiales sans rien casser.
---

## 4. Tester sur votre ordinateur

La page **`test-env/test.html`** est un environnement de test **séparé** : elle n'est **jamais publiée** et ses tirages fictifs n'ont aucun lien avec les vrais.

1. Décompressez le projet.
2. Double-cliquez sur **`test-env/test.html`**.
3. Avec le **panneau de test** (bandeau rouge « ENVIRONNEMENT DE TEST »), vous pouvez :
   - choisir une **date et une heure simulées** (par exemple 8 h 59, puis 9 h 01) ;
   - **simuler les 24 journées** ;
   - créer un tirage **où Ludovic gagne** (calendrier 1, 2 ou 3) et l'ouvrir ;
   - lancer **uniquement le show de Ludovic** ;
   - tester les **feux d'artifice** et la **fanfare** ;
   - **tester le vrai verrou temporel** : un tirage fictif est scellé pour dans 15 secondes. Le panneau montre qu'il est illisible tout de suite, puis qu'il s'ouvre tout seul quand drand publie la clé.

> ⚠️ Le bouton « Ludovic gagnant » n'existe que dans cette page de test. Un test automatique vérifie qu'aucune fonction de forçage n'est présente dans le site publié (`docs/`).

---

## 5. Mettre le site en ligne (pas à pas)

Tout se fait dans le navigateur, en 10 minutes environ.

### Étape 1 : Compte GitHub
Créez un compte gratuit sur **github.com** (*Sign up*) si vous n'en avez pas.

### Étape 2 : Créer le dépôt
1. En haut à droite, cliquez sur **+** puis **New repository**.
2. Nom : par exemple `grand-tirage-m2f`. Cochez **Public**. Cliquez sur **Create repository**.

### Étape 3 : Envoyer les fichiers
1. Sur la page du dépôt vide, cliquez sur **uploading an existing file**.
2. Ouvrez le dossier du projet, **sélectionnez tout son contenu** (`docs`, `scripts`, `tests`, `test-env`, `package.json`, `package-lock.json`, `README.md`…), puis glissez-le dans la page. Ne glissez pas `node_modules` s'il existe.
3. Vérifiez que `docs/data/tirages-scelles.json` fait bien partie de l'envoi.
4. Cliquez sur **Commit changes**.

### Étape 4 : Activer le site
1. Ouvrez **Settings**, puis **Pages** dans le menu de gauche.
2. Sous **Build and deployment**, réglez **Source** sur **Deploy from a branch**.
3. Dans **Branch**, choisissez **main**, puis le dossier **/docs**. Cliquez sur **Save**.
4. Attendez 1 à 2 minutes et rechargez la page. L'adresse du site apparaît en haut, sous la forme `https://VOTRE-IDENTIFIANT.github.io/grand-tirage-m2f/`.

🎉 **C'est cette adresse qu'il faut transmettre à l'équipe.** Avant le 1er décembre, le site affiche un compte à rebours et toutes les cases sont fermées.

Seul le dossier `docs/` est publié : l'environnement de test et les scripts ne sont pas accessibles en ligne.

### Pour modifier quelque chose plus tard
Ouvrez le fichier sur GitHub, cliquez sur le crayon ✏️, puis **Commit changes**. Pour une photo : ouvrez `docs/photos`, puis **Add file > Upload files** avec le même nom de fichier. Le site se met à jour en 1 à 2 minutes.

> ⛔ Ne modifiez **jamais** `docs/data/tirages-scelles.json` : ce sont les tirages officiels scellés. Le moindre changement les rendrait illisibles.

---

## 6. Le QR code

Ouvrez **`VOTRE-ADRESSE/qr.html`** (ajoutez `qr.html` à la fin de l'adresse du site). Le QR code y est généré **à partir de l'adresse réelle de la page**, et jamais d'une adresse inventée. Vous pouvez le **télécharger** en PNG ou l'**imprimer**.

---

## 7. Checklist finale avant le 1er décembre

| ✔ | Vérification | Comment |
|---|---|---|
| ☐ | Les 50 participants sont présents | Section « Les 50 participants » du site en ligne |
| ☐ | La liste des participants est la bonne | Onglet Équipe : tous les prénoms et initiales |
| ☐ | Les 24 journées sont créées | La grille affiche les cases 1 à 24, toutes verrouillées avant le 1er |
| ☐ | Fuseau `Europe/Paris` | Le compte à rebours vise le mardi 1er décembre à 13 h |
| ☐ | Tirages faits et scellés | `docs/data/tirages-scelles.json` est présent sur GitHub (24 entrées chiffrées) |
| ☐ | Ouverture indépendante des visites et de tout robot | Rien à lancer : c'est le verrou temporel qui ouvre |
| ☐ | Le verrou fonctionne vraiment | Page de test : « Tester le vrai verrou temporel » |
| ☐ | Animation classique | Page de test : « Ouvrir un tirage sans Ludovic » |
| ☐ | Show de Ludovic, feux d'artifice sur mobile | Page de test, puis le site en ligne sur votre téléphone |
| ☐ | Environnement de test séparé | `VOTRE-ADRESSE/test-env/test.html` doit renvoyer une erreur 404 |
| ☐ | Le lien public fonctionne | Ouvrez-le sur votre téléphone en 4G |
| ☐ | QR code = vraie adresse | Scannez `VOTRE-ADRESSE/qr.html` |

**Le 1er décembre à 13 h** : ouvrez le site. La case 1 s'ouvre dans les secondes qui suivent 13 h, sans rien faire.

---

## 8. Questions fréquentes

**Est-ce que je peux voir les résultats à l'avance, moi l'organisatrice ?**
Non. Le fichier ne contient que des données chiffrées, et la clé de chaque jour n'existera qu'à 13 h ce jour-là. Vous découvrirez les gagnants en même temps que tout le monde.

**Que voit-on dans le fichier `tirages-scelles.json` ?**
Pour chaque jour : la date, l'heure d'ouverture, le numéro de « tour » drand attendu et un bloc chiffré illisible. Aucun prénom.

**La case reste sur « Ouverture… ».**
Le site n'arrive pas à joindre le réseau drand (réseau d'entreprise restrictif, coupure…). Il réessaie tout seul. Essayez depuis un téléphone en 4G. Une fois une journée ouverte, elle est mémorisée dans le navigateur.

**Peut-on refaire le tirage ?**
Le script `npm run sceller` refuse d'écraser un tirage existant, par principe d'équité. Pour repartir de zéro avant le 1er décembre (par exemple si la liste des participants changeait), il faudrait supprimer le fichier scellé et relancer le script, avec Node.js 20 ou plus.

**Le son ne marche pas.**
Il est coupé par défaut : touchez « Son coupé » en haut à droite. Sur iPhone, désactivez aussi le mode silencieux.

**Et après le 24 décembre ?**
Le site reste consultable avec tout l'historique et les statistiques.

---

## 🧪 Version démo (une case toutes les 10 minutes)

Une fois le site en ligne, la démo est accessible à l'adresse **`VOTRE-ADRESSE/demo/`**.

- Elle fonctionne **exactement comme la vraie** : même calendrier, mêmes animations (y compris le show de Ludovic), même verrou temporel drand. La seule différence : **une case s'ouvre toutes les 10 minutes** au lieu de chaque jour à 13 h.
- Les tirages sont **fictifs** (fichier `docs/demo/data/demo-scelles.json`) et n'ont **aucun lien** avec les vrais tirages de décembre.
- Créneaux disponibles : du **mercredi 2 décembre 15 h** au **lundi 7 décembre 23 h 50**.
- **Un seul calendrier de démo, identique pour tout le monde** : la case 1 s'ouvre le mercredi 2 décembre à 15 h, puis une case toutes les 10 minutes. Après la case 24, un nouveau cycle de 24 cases recommence (toutes les 4 heures : 15 h, 19 h, 23 h, 3 h…).

---

## 9. Organisation des fichiers

```
grand-tirage-m2f/
├── docs/                           ← LE SITE PUBLIÉ (GitHub Pages, dossier /docs)
│   ├── index.html                  ← page principale
│   ├── demo/                       ← version démo (une case toutes les 10 min, tirages fictifs)
│   ├── qr.html                     ← QR code généré depuis l'adresse réelle
│   ├── data/tirages-scelles.json   ← les 24 tirages officiels, chiffrés — NE PAS MODIFIER
│   ├── css/style.css               ← design
│   ├── js/participants.js          ← la liste des 50 participants (source unique)
│   ├── js/unseal.js                ← ouverture des tirages à 13 h (verrou temporel drand)
│   ├── js/app.js                   ← calendrier, révélation, show de Ludovic, historique, stats
│   ├── js/effects.js               ← confettis et feux d'artifice
│   ├── js/sound.js                 ← sons synthétisés (aucun fichier audio)
│   ├── js/vendor/                  ← bibliothèques compilées (tlock-js, qrcode-generator)
│   └── photos/                     ← photo de Ludovic (carte FUT + avatar)
├── scripts/
│   ├── lib.mjs                     ← tirage (aléatoire cryptographique), fuseau, scellement
│   ├── sceller.mjs                 ← fait et scelle les 24 tirages (une seule fois)
│   └── vendor-src/                 ← sources des bibliothèques compilées
├── tests/                          ← tests automatiques
└── test-env/                       ← environnement de test local, JAMAIS publié
```

**Tests automatiques** (`npm install` puis `npm test`) : liste exacte des 50 participants, 3 gagnants distincts, calendriers 1-2-3, équité statistique sur 130 000 tirages, fuseau et changement d'heure, ouverture de chaque journée à 13 h (jamais avant), scellement réel avec une vraie clé drand, rejet d'une clé falsifiée ou d'un autre jour, absence de résultats en clair et d'outils de test dans le site publié.

Joyeuses fêtes à toute le pôle M2F ! 🎄✨
