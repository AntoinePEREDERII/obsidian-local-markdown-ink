# Local Markdown Ink

Prototype pour écrire au Pencil sur une note Markdown déjà affichée en mode lecture dans Obsidian. Le bouton plume du ruban ou la commande **Toggle pen overlay** active ou désactive l’écriture sur la partie visible. Chaque trait terminé est enregistré localement. Les traits compatibles réapparaissent automatiquement dans la note active en mode lecture.

**Fondation expérimentale, sans validation sur iPad.** Fermer la couche avant de faire défiler la note ou de suivre un lien. Le doigt ne dessine pas. Le changement de vue ferme la couche. Aucun outil de suppression pour l’instant. Une modification de la note ou de sa mise en page peut rendre les traits inaccessibles. Utiliser uniquement des notes fictives.

[Confidentialité et limites](docs/privacy.md) · [Comparatif et sources](docs/alternatives.md) · [Licence 0BSD](LICENSE)

## Construire et vérifier

Node 24 et npm. Depuis la racine du dépôt, exécuter dans cet ordre les mêmes contrôles que la CI.

```sh
npm ci
npm run lint
npm run build
npm test
```

Le [modèle officiel Obsidian](https://github.com/obsidianmd/obsidian-sample-plugin) fournit la base TypeScript et esbuild. Le build navigateur produit main.js et laisse seulement obsidian externe. Les tests Node exécutent ce bundle avec des objets simulés. Ils ne valident ni WebKit ni le matériel.

## Essai manuel sur iPad à réaliser

1. Préparer un coffre de test vide et local, sans synchronisation ni autre plugin communautaire, sous Obsidian 1.8.7 ou plus récent. Installer manuellement main.js, styles.css et manifest.json dans `.obsidian/plugins/local-markdown-ink/`. Copier [observatoire.md](fixtures/observatoire.md) dans ce coffre et activer le plugin.
2. Après cette préparation, relever les fichiers et leurs empreintes, y compris les dossiers cachés. Comparer aussi le trafic avec et sans le plugin pour distinguer les activités de l’hôte.
3. En mode lecture, lancer la commande, entourer Sélène au Pencil et poser la paume. Vérifier précision, latence, rejet du doigt, puis fermer la couche. Refaire après défilement. Vérifier aussi hors ligne.
4. Quitter complètement Obsidian, rouvrir la même note en lecture sans toucher à la plume. Vérifier l’alignement. Contrôler que le Markdown est identique octet par octet, sans écriture dans le coffre ni requête attribuable au plugin.
5. Dans un essai distinct, changer l’orientation, puis insérer manuellement une ligne avant le titre. Vérifier le refus de relecture en cas de signature différente. Consigner les versions d’iPadOS, d’Obsidian et du Pencil et les éventuels décalages.

## Backlog V0.1

- Valider sur iPad le parcours Pencil, fermeture, rechargement et les contrôles de confidentialité ci-dessus.
- Permettre le défilement au doigt et éprouver l’alignement après rotation, zoom et changement de police.
- Ajouter effacement local, gestion du quota et récupération explicite des traits après modification ou renommage.

## Si les traits ne réapparaissent pas

Le cadre vert indique que le dessin est actif. Une variation de hauteur seule est tolérée à la réouverture. Si D3 signale une largeur différente, rétablir l’orientation et les volets d’origine puis relancer la commande. Si la police a changé, revenir au réglage précédent. En cas de changement de date ou de taille du fichier, les données restent masquées. Ne pas effacer le stockage de l’application.

La double touche sur le corps du Pencil Pro et le pincement ne sont pas pris en charge. Le bouton plume du ruban ou la commande **Toggle pen overlay** peut être associée à un raccourci clavier dans Obsidian.

## Retrouver les annotations

Quitter le dessin laisse les traits visibles et rend la sélection de texte disponible. Dans le même coffre sur le même appareil, rouvrir le même fichier en lecture. La plume sert uniquement à écrire. Pendant le dessin, le compteur affiche les traits chargés et augmente après chaque sauvegarde locale réussie. Vérifier ce nombre après redémarrage. Un nouveau coffre de test démarre avec son propre stockage. Ne pas déplacer la note, supprimer le coffre ou réinitialiser Obsidian pour tenter une récupération.

Pendant le dessin, la sélection de texte est bloquée dans la vue. Pour copier du texte, fermer la couche. Vérifier sur iPad les appuis prolongés, la paume et les petits traits rapides. Un trait annulé par le système doit être retracé.
