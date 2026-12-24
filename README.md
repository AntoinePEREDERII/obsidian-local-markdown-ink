# Local Markdown Ink

Prototype 0.2.1 pour écrire au Pencil sur une note Markdown déjà affichée en mode lecture dans Obsidian. Le bouton plume du ruban ou la commande **Toggle pen overlay** active ou désactive l’écriture sur la partie visible. Chaque trait terminé est enregistré localement. Les traits compatibles réapparaissent automatiquement dans la note active en mode lecture.

**Validation de cette version sur iPad encore nécessaire.** Fermer la couche avant de faire défiler la note ou de suivre un lien. Le doigt ne dessine pas. Le changement de vue ferme la couche. Une modification de la note ou de sa mise en page peut rendre les traits inaccessibles. Utiliser uniquement des notes fictives.

[Confidentialité et limites](docs/privacy.md) · [Comparatif et sources](docs/alternatives.md) · [Licence 0BSD](LICENSE)

## Barre flottante

En lecture, toucher **Annoter** en bas de la note active. Le cadre vert et le compteur indiquent que le dessin est actif. Utiliser le Pencil sur la page et le doigt ou le Pencil sur les boutons.

- **Stylo** et **Surligneur** gardent chacun leur couleur pendant la séance. Six pastilles permettent de la changer.
- **Double toucher à un doigt** sur la note pendant le dessin pour basculer entre le dernier outil et la gomme. Lever le Pencil avant le geste. Deux contacts rapprochés en 350 ms maximum. La couleur de l’outil est conservée.
- **Épaisseur** du stylo réglable avec le bouton **2 px** (2, 4, puis 1 px). La pression transmise par la vue module la largeur. Sans pression exploitable, la largeur de base est utilisée.
- **Formes** avec le stylo ou le surligneur. Dessiner une ligne assez droite, un rectangle ou une ellipse fermée et maintenir la pointe environ 550 ms avant de la lever. Bouger de plus de 4 px pour reprendre le dessin libre. Les formes reconnues ont une largeur uniforme.
- **Gomme** ouvre les choix. Toucher **Gomme** à nouveau avec la pointe pour revenir à l’outil précédent. **Trait** enlève les traits touchés. **Pixel** applique un masque de 12 px de diamètre aux traits traversés. Les traits masqués restent comptés. **Tout effacer** puis **Confirmer** vide les annotations de cette note, y compris les ancrages masqués. Annuler avant de terminer si nécessaire.
- **Annuler** et **Rétablir** enregistrent le résultat localement. Les 50 dernières opérations sont disponibles pendant la séance. Un nouveau trait après annulation ferme la possibilité de rétablir les opérations annulées.
- **Terminer** laisse les traits visibles et rend la navigation disponible. L’historique de la séance est libéré.

Les anciens traits sont lus en rouge. Éviter de réécrire avec une ancienne version qui ne conserve pas les couleurs. Pour une mise à jour dans un coffre fictif existant, fermer Obsidian puis remplacer uniquement les trois fichiers du plugin dans son dossier. Conserver le coffre, le chemin du Markdown et le stockage local de l’application.

## Pincement du Pencil Pro via Raccourcis (expérimental)

Le plugin reçoit une [URI locale Obsidian](https://docs.obsidian.md/Reference/TypeScript+API/Plugin/registerObsidianProtocolHandler). L’association au geste dépend des réglages proposés sur l’iPad. Tester d’abord avec le coffre fictif ouvert sur observatoire.md en mode lecture.

1. Dans **Raccourcis**, créer un raccourci nommé **Palette Ink**. Ajouter l’action **URL** et saisir exactement `obsidian://local-ink-palette`.
2. Ajouter **Ouvrir les URL**. Exécuter le raccourci une fois à la main. Obsidian doit passer en mode annotation avec la palette ouverte.
3. Dans **Réglages → Apple Pencil → Pincement**, si l’option **Exécuter un raccourci** est disponible, sélectionner **Palette Ink**. Le libellé dépend de la langue et de la version d’iPadOS. Ce choix système peut remplacer l’action de pincement dans les autres apps et ouvrir Obsidian depuis une autre app.
4. Lever la pointe et pincer. En cours de séance, chaque appel réduit ou redéploie la palette sans perdre l’outil ni l’historique. Vérifier l’annulation après réouverture. Si le raccourci manuel fonctionne mais pas le geste, vérifier l’association dans les réglages du Pencil.

Le bouton **Réduire** puis **Palette** offre la même bascule sans Raccourcis. Le dessin reste actif en mode réduit. **Terminer** quitte le dessin. Le double toucher matériel reste indisponible.

## Quand la documentation change

Sur une copie fictive, souligner une phrase, terminer, insérer un paragraphe au-dessus et rouvrir en lecture à largeur et police identiques. Les nouveaux traits peuvent suivre un titre, paragraphe, élément de liste, bloc de code ou ligne de tableau si ce bloc rendu reste unique, inchangé et de même hauteur. Le point de départ sert à choisir le bloc proche. Une note renommée, du texte réécrit, un passage répété ou un bloc hors du rendu peuvent empêcher la correspondance. Les traits incertains sont masqués et conservés. Une empreinte identique ne garantit pas la bonne position. Pas de connexion au dépôt distant.

## Construire et vérifier

Node 24 et npm. Depuis la racine du dépôt, exécuter dans cet ordre les mêmes contrôles que la CI.

```sh
npm ci
npm run lint
npm run build
npm test
```

Après le build, exécuter `python3 scripts/package.py` pour créer et vérifier les ZIP locaux dans `dist/`. Ink contient le coffre fictif. Plugin contient uniquement le dossier à installer. Aucune publication automatique.

Le [modèle officiel Obsidian](https://github.com/obsidianmd/obsidian-sample-plugin) fournit la base TypeScript et esbuild. Le build navigateur produit main.js et laisse seulement obsidian externe. Les tests Node exécutent ce bundle avec des objets simulés. Ils ne valident ni WebKit ni le matériel.

## Essai manuel sur iPad à réaliser

1. Préparer un coffre de test vide et local, sans synchronisation ni autre plugin communautaire, sous Obsidian 1.8.7 ou plus récent. Installer manuellement main.js, styles.css et manifest.json dans `.obsidian/plugins/local-markdown-ink/`. Copier [observatoire.md](fixtures/observatoire.md) dans ce coffre et activer le plugin.
2. Après cette préparation, relever les fichiers et leurs empreintes, y compris les dossiers cachés. Comparer aussi le trafic avec et sans le plugin pour distinguer les activités de l’hôte.
3. En mode lecture, toucher **Annoter**, entourer Sélène au Pencil et poser la paume. Vérifier précision, latence, rejet du doigt, puis fermer la couche. Refaire après défilement. Vérifier aussi hors ligne.
4. Quitter complètement Obsidian, rouvrir la même note en lecture sans toucher à la plume. Vérifier l’alignement. Contrôler que le Markdown est identique octet par octet, sans écriture dans le coffre ni requête attribuable au plugin.
5. Vérifier le double toucher avec un doigt après un surlignage bleu. Gommer, annuler, rétablir, puis revenir au surligneur bleu par double toucher. Vérifier que la paume et deux points au stylet ne changent pas d’outil.
6. Dans un essai distinct, changer l’orientation, puis insérer manuellement une ligne avant le titre. Vérifier le déplacement des traits ancrés et le masquage des traits ambigus. Consigner les versions d’iPadOS, d’Obsidian et du Pencil et les éventuels décalages.

## Backlog

- Valider sur iPad le parcours Pencil, fermeture, rechargement et les contrôles de confidentialité ci-dessus.
- Permettre le défilement au doigt et éprouver l’alignement après rotation, zoom et changement de police.
- Ajouter la gestion du quota et la récupération explicite des traits après modification ou renommage.

## Si les traits ne réapparaissent pas

Le cadre vert indique que le dessin est actif. Une variation de hauteur seule est tolérée à la réouverture. Si D3 signale une largeur différente, rétablir l’orientation et les volets d’origine puis relancer la commande. Si la police a changé, revenir au réglage précédent. Après modification, les anciens traits sans ancrage peuvent rester masqués. Ne pas effacer le stockage de l’application.

Le double toucher sur le corps du Pencil Pro et le pincement utilisent des API natives comme [UIPencilInteraction](https://developer.apple.com/documentation/uikit/uipencilinteraction). Aucun événement correspondant trouvé dans les interfaces publiques Obsidian et DOM utilisées ici. Le raccourci tactile se fait sur l’écran. Le bouton plume du ruban ou la commande **Toggle pen overlay** peut être associée à un raccourci clavier dans Obsidian.

## Retrouver les annotations

Quitter le dessin laisse les traits visibles et rend la sélection de texte disponible. Dans le même coffre sur le même appareil, rouvrir le même fichier en lecture. La plume sert uniquement à écrire. Pendant le dessin, le compteur affiche les traits chargés et augmente après chaque sauvegarde locale réussie. Vérifier ce nombre après redémarrage. Un nouveau coffre de test démarre avec son propre stockage. Ne pas déplacer la note, supprimer le coffre ou réinitialiser Obsidian pour tenter une récupération.

Pendant le dessin, la sélection de texte est bloquée dans la vue. Pour copier du texte, fermer la couche. Vérifier sur iPad les appuis prolongés, la paume et les petits traits rapides. Un trait annulé par le système doit être retracé.
