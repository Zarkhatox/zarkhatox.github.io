# Wikisaac — v0.1.2 alpha

Wikisaac est un compagnon web non officiel pour The Binding of Isaac: Repentance+. Il permet de parcourir les objets, trinkets, ramassables et personnages, de rechercher une fiche et de filtrer les objets passifs et activables par pool grâce aux boutons situés au-dessus des objets passifs. L’interface propose le français et l’anglais ainsi qu’un choix de version du jeu.

Cette première version est une alpha : les données et traductions peuvent être incomplètes ou contenir des erreurs. Les sources et crédits sont indiqués dans l’application.

## Recherche et marques de complétion

Avec une recherche en cours, **Échap** efface le champ et recentre la vue à 1×. Le bouton **×** efface le champ en conservant le cadrage.

Le bouton **Road to Dead God** ouvre le guide visuel de déblocage. Faites défiler l’image verticalement ; sur petit écran, elle défile aussi horizontalement pour rester lisible. Choisissez une catégorie pour revenir au wiki.

L’onglet **Completion Marks** présente les 12 marques de Repentance et Repentance+. Sélectionnez une marque pour voir son objectif, ses variantes et les récompenses par personnage. Dans la fiche d’un personnage, sélectionnez un symbole pour consulter sa récompense ou le post-it entier pour voir les conditions du mode Difficile.

Les objectifs et les récompenses des 34 personnages sont dans `data/completion_marks.json`. Les sprites de `data/completion_marks/` conservent les noms des fichiers du [wiki](https://bindingofisaacrebirth.wiki.gg/wiki/Completion_Marks).

## Démarrage

Sous Windows, lancez `Lancer Wikisaac Web.cmd` (Node.js est nécessaire). Le site s’ouvre dans le navigateur.

Pour utiliser un terminal : `node serve_web.js`, puis ouvrez http://127.0.0.1:8765/ ; `Ctrl+C` arrête le serveur.

Pour l’hébergement statique, publiez `index.html`, `credits.html`, `app.js`, `scene.js`, `styles.css` et les dossiers `assets/`, `data/` et `fonts/`. Certaines données peuvent être régénérées depuis le projet voisin `TBOI_wikiView` ; consultez son README pour les instructions. Cette opération écrase notamment `data/reference.tsv` et `data/reference_sources.tsv` : conservez les fiches de coffres ajoutées ici avant de la lancer.

Le site est également publié à la racine `https://zarkhatox.github.io/` depuis le dépôt `zarkhatox.github.io`. Pour mettre à jour les deux adresses, envoyez la branche `main` vers les deux dépôts : `git push origin main` puis `git push root-pages main`. Le fichier `ads.txt` doit rester à la racine du site.
