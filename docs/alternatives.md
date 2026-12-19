# Annoter du Markdown sur iPad

Revue documentaire du 19 décembre 2026. Aucun de ces produits n’a été installé ou testé ici. Les gestes, l’ancrage et les formats ci-dessous sont annoncés par les auteurs. La synchronisation effective dépend notamment des dossiers et extensions inclus par le service choisi.

| Critère | Ink-Annotation (Basic) | HandNote | AnnoLeaf |
| --- | --- | --- | --- |
| iPad et Pencil | iPadOS et Pencil annoncés. Stylo et surligneur sur un rendu stabilisé, gomme, sauvegarde automatique. | Pencil pour écrire, doigt pour éditer ou naviguer, pression et inclinaison annoncées. Le README distingue les vidéos 0.8.1 des contrôles physiques encore attendus. | Non vérifié |
| Modification du Markdown | Instantané de mise en page. Après réécriture, les traits ne suivent pas automatiquement le texte et peuvent nécessiter un nouveau tracé. | Traits liés à une ligne, surlignages aux mots. Suivi annoncé, résultat incertain si l’ancre disparaît ou devient ambiguë. | Non vérifié |
| Emplacement | Source intacte. Un fichier .ink.json avec traits et mise en page dans annotations/ sous le dossier du plugin dans le coffre. | Source intacte. À côté de Note.md dans le coffre, Note (HandNote).handnote ou ancien Note.md.handnote. | Non vérifié |
| Synchronisation possible | Le dossier caché du plugin, si inclus, peut transporter les annotations et leur instantané. Copier seulement le .md les omet. | Fichiers .handnote et, si inclus, journal et sauvegardes sous .obsidian/plugins/handnote/. Progression de lecture des carnets paginés en option via HandNote Sync/ et ses JSON. | Non vérifié |
| Licence | GPL-3.0-or-later pour Basic selon le README. Offre Pro distincte. | MIT pour le dépôt public. | Inconnue, aucune réutilisation autorisée présumée |

## Sources et limites

- [Index officiel](https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins.json) pour les identifiants ink-annotation et handnote.
- [Ink-Annotation, utilisation, stockage et limites](https://github.com/jepicaju862-lab/ink-annotation#readme) et [licence](https://github.com/jepicaju862-lab/ink-annotation/blob/HEAD/LICENSE). Le README donne mobile-ink-annotation-basic en exemple. Le [manifeste](https://github.com/jepicaju862-lab/ink-annotation/blob/HEAD/manifest.json) indique ink-annotation et le [bundle](https://github.com/jepicaju862-lab/ink-annotation/blob/HEAD/main.js) résout le répertoire depuis le manifeste (lecture statique).
- [HandNote, Zoom and annotate Markdown notes](https://github.com/Pilgrimagecoding/obsidian-handnote-public#zoom-and-annotate-markdown-notes), [confidentialité](https://github.com/Pilgrimagecoding/obsidian-handnote-public/blob/HEAD/PRIVACY.md) et [licence](https://github.com/Pilgrimagecoding/obsidian-handnote-public/blob/HEAD/LICENSE).
- AnnoLeaf n’a pu être identifié avec certitude dans l’index ou par [recherche publique GitHub](https://github.com/search?q=AnnoLeaf&type=repositories). Recherche web générale bloquée ici. Obtenir la page de l’éditeur avant de conclure sur ces cinq critères. Une absence de documentation ne démontre aucune absence de fonctionnalité.

## Décision pour la V0.1

Les deux formats documentés permettent de conserver le Markdown intact mais créent des fichiers dans le coffre. Nous retenons une couche sur le rendu existant et un stockage local séparé. En cas de changement détecté, conserver les données et suspendre leur affichage pour éviter de désigner un passage erroné. Le suivi sémantique reste hors périmètre.

Aucun code repris de ces alternatives. Une redistribution de code MIT doit conserver copyright et permission. Une adaptation GPL distribuée demanderait une analyse du copyleft, des notices et du code source correspondant. Seul le [modèle officiel](https://github.com/obsidianmd/obsidian-sample-plugin/blob/HEAD/LICENSE) déjà présent sert de base. Sa licence 0BSD permet modification et redistribution sans condition d’attribution. Le fichier LICENSE est conservé.
