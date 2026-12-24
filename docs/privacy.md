# Confidentialité de la V0.2

À l’ouverture de la note active en lecture, le plugin consulte automatiquement les traits locaux associés à son chemin. Il superpose un canevas au rendu existant. Il n’appelle aucune API d’écriture du coffre, ne réécrit pas le Markdown et ne crée ni fichier compagnon ni data.json. L’installation manuelle des fichiers du plugin et les changements de configuration effectués par Obsidian sont distincts du tracé.

## Données locales

Les API [App.loadLocalStorage](https://docs.obsidian.md/Reference/TypeScript+API/App/loadLocalStorage) et [App.saveLocalStorage](https://docs.obsidian.md/Reference/TypeScript+API/App/saveLocalStorage) utilisent le stockage local de l’application, séparé par coffre. La clé contient le préfixe local-markdown-ink:v1: et le chemin relatif de la note. La valeur contient les coordonnées des traits, leur couleur, les largeurs calculées, les masques de gomme et le type de tracé, la date de modification, la taille du fichier, la largeur et la hauteur de défilement du rendu et la taille de police. Pour retrouver un passage après modification, le plugin lit le texte des blocs rendus de la note active. Il conserve pour le bloc associé une empreinte non cryptographique dérivée du type, du texte et de sa longueur, et sa position et sa hauteur. Une empreinte peut révéler un texte facile à deviner. Aucun texte brut ni capture de la note enregistré. Le chemin et l’écriture manuscrite peuvent révéler des informations sensibles. Aucun chiffrement propre au plugin.

À la fin de chaque trait, le plugin réenregistre la série complète. Une erreur de stockage signalée interrompt le dessin avec un avertissement. Le quota est limité. Une modification de date ou de taille déclenche une recherche des ancrages. Une largeur ou une police différente, ou des données invalides, bloquent la relecture. La hauteur de défilement seule ne bloque plus la réouverture. Ce contrôle peut manquer un déplacement du contenu, notamment si un élément change de hauteur. Renommer ou supprimer la note laisse les données sous l’ancienne clé. La gomme Pixel conserve les coordonnées originales sous un masque. Trait retire les tracés touchés. Tout effacer vide la série de la note après confirmation, sans effacer sa clé ni garantir un effacement sécurisé. L’historique reste en mémoire pendant la séance de dessin. Pas de purge automatique. Une suppression des données de l’application peut perdre les traits.

## Raccourci local facultatif

Le plugin enregistre l’action `obsidian://local-ink-palette` auprès d’Obsidian. Toute application ou lien capable d’ouvrir cette URI peut demander l’affichage ou la réduction de la palette dans la note active en lecture. Le gestionnaire ignore les paramètres. Il ne choisit aucun fichier et ne sauvegarde ni ne supprime de trait. Le raccourci recommandé contient uniquement cette URI fixe, sans nom de coffre, chemin, texte ni donnée manuscrite. Les éventuels réglages de synchronisation de l’app Raccourcis dépendent du système.

## Réseau et sauvegardes

Le code du plugin ne déclenche aucune requête réseau et n’intègre ni télémétrie ni service de synchronisation. Il ne relance pas le rendu Markdown. Obsidian, les ressources distantes des notes, d’autres extensions et le système peuvent avoir leur propre activité. Le téléchargement des outils de développement et la CI ne font pas partie de l’exécution du plugin.

Les traits ne sont pas des fichiers à synchroniser avec le coffre. **L’inclusion du stockage local dans les sauvegardes ou transferts iPadOS est inconnue.** Aucune garantie d’exclusion ni de restauration. Le comportement réel du stockage et le trafic sur appareil restent à vérifier selon le [protocole](../README.md).
