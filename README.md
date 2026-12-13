# Wikisaac — v0.1.2 alpha

Wikisaac est un compagnon web non officiel pour The Binding of Isaac: Repentance+. Il permet de parcourir les objets, trinkets, ramassables et personnages, de rechercher une fiche et de filtrer les objets passifs et activables par pool grâce aux boutons situés au-dessus des objets passifs. L’interface propose le français et l’anglais ainsi qu’un choix de version du jeu.

Cette première version est une alpha : les données et traductions peuvent être incomplètes ou contenir des erreurs. Les sources et crédits sont indiqués dans l’application.

## Démarrage

Sous Windows, lancez `Lancer Wikisaac Web.cmd` (Node.js est nécessaire). Le site s’ouvre dans le navigateur.

Pour utiliser un terminal : `node serve_web.js`, puis ouvrez http://127.0.0.1:8765/ ; `Ctrl+C` arrête le serveur.

Pour l’hébergement statique, publiez `index.html`, `credits.html`, `app.js`, `scene.js`, `styles.css` et les dossiers `assets/`, `data/` et `fonts/`. Les données sont régénérées depuis le projet voisin `TBOI_wikiView` ; consultez son README pour les instructions.

Le site est également publié à la racine `https://zarkhatox.github.io/` depuis le dépôt `zarkhatox.github.io`. Pour mettre à jour les deux adresses, envoyez la branche `main` vers les deux dépôts : `git push origin main` puis `git push root-pages main`. Le fichier `ads.txt` doit rester à la racine du site.
