# Wikisaac — v1.3.2 alpha

Wikisaac est un compagnon web non officiel pour **The Binding of Isaac: Repentance et Repentance+**. Il permet d’explorer les objets, trinkets, ramassables, personnages et marques de complétion sur une grande carte interactive.

Le wiki est disponible à l’adresse **[zarkhatox.github.io](https://zarkhatox.github.io/)**. Le projet est en alpha : les données et les traductions peuvent être incomplètes ou contenir des erreurs.

## Explorer le wiki

- Utilisez les boutons de catégories pour vous déplacer entre les grilles, puis sélectionnez une icône pour ouvrir sa fiche. Les coffres sont regroupés à droite des autres ramassables.
- Les objets passifs, les objets actifs et les trinkets sont regroupés dans leurs grilles selon les couleurs de leurs sprites.
- Faites glisser la carte pour la déplacer : son mouvement est limité pour conserver le contenu à proximité. Utilisez la molette ou les boutons « − » et « + » pour choisir un zoom de 0,5×, 1× ou 2×. Le bouton « ⌂ » recentre la vue.
- Recherchez une fiche par son nom ou son identifiant. Le bouton **×** efface la recherche sans changer le cadrage ; **Échap** l’efface et recentre la vue à 1×.
- Les boutons au-dessus des objets passifs filtrent les objets passifs et actifs par pool. Ceux au-dessus des trinkets filtrent ces derniers par source d’obtention.
- La catégorie « Rooms » présente les types de salles, leurs conditions d’accès et leurs particularités, avec les portes ou les icônes correspondantes.
- La catégorie « Transformations » présente leurs effets et les objets qui y contribuent ; Necromancer est propre à Repentance+.
- À la première visite, le site utilise le français si le navigateur est configuré en français, et l’anglais sinon. Dans les options, choisissez le français ou l’anglais et la version du jeu : Repentance, Repentance+ ou toutes les versions. Ces réglages sont conservés dans le navigateur et prioritaires lors des visites suivantes.

## Progression

**Completion Marks** présente les 12 marques de Repentance et Repentance+. Sélectionnez une marque pour voir son objectif, ses variantes et les récompenses par personnage. Dans la fiche d’un personnage, sélectionnez un symbole pour consulter sa récompense, ou le post-it entier pour voir les conditions du mode Difficile.

**Road to Dead God** ouvre le guide visuel de déblocage créé par u/imivani. L’image défile verticalement et, sur petit écran, horizontalement. Appuyez à nouveau sur son bouton ou sur **Échap** pour revenir à la vue principale recentrée. Vous pouvez aussi choisir une catégorie pour y revenir directement.

## Lancer le projet en local

Node.js est nécessaire ; aucune dépendance supplémentaire n’est à installer.

Sous Windows, lancez `Lancer Wikisaac Web.cmd` pour démarrer le serveur et ouvrir le site dans le navigateur.

Vous pouvez aussi lancer le serveur depuis un terminal :

```sh
node serve_web.js
```

Ouvrez ensuite [http://127.0.0.1:8765/](http://127.0.0.1:8765/). Arrêtez le serveur avec `Ctrl+C`. La variable d’environnement `WIKISAAC_PORT` permet de choisir un autre port.

## Organisation et publication

Le site est statique : `index.html`, `credits.html`, `app.js`, `scene.js`, `styles.css`, `ads.txt` et les dossiers `assets/`, `data/` et `fonts/` doivent être conservés à la racine de l’hébergement. Le serveur local fournit ces fichiers et empêche l’accès au dossier `.git`.

Les objectifs et les récompenses des 34 personnages se trouvent dans `data/completion_marks.json`, et leurs images dans `data/completion_marks/`. Les autres fiches et ressources sont également dans `data/`. Certaines données peuvent être régénérées depuis le projet voisin `TBOI_wikiView` ; consultez son README avant de le faire. Cette opération écrase notamment `data/reference.tsv` et `data/reference_sources.tsv` : conservez les fiches de coffres ajoutées ici.

Les fiches des salles sont dans `data/rooms.json` et les sprites de portes et icônes correspondants dans `data/rooms/`.

Les fiches des transformations sont dans `data/transformations.json` et leurs illustrations dans `data/transformations/`.

Après une modification des objets, des trinkets ou de leurs sprites, régénérez leurs classements par couleur sous Windows avec `powershell -NoProfile -File tools/generate-item-color-order.ps1`. Les résultats sont enregistrés dans `data/item_color_order.json`, `data/active_color_order.json` et `data/trinket_color_order.json`.

Le site est publié depuis la branche `main` du dépôt [zarkhatox.github.io](https://github.com/Zarkhatox/zarkhatox.github.io). Pour le mettre à jour, poussez cette branche et le tag de version associé vers `origin` :

```sh
git push origin main vX.Y.Z
```

## Sources et crédits

Les informations et les sprites proviennent de différentes sources. Wikisaac est un projet de fans non officiel, sans affiliation avec les créateurs ou éditeurs de The Binding of Isaac. Consultez la [page des crédits](credits.html).
