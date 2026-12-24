# Confidentialité de la V0.1

À l’ouverture de la note active en lecture, le plugin consulte automatiquement les traits locaux associés à son chemin. Il superpose un canevas au rendu existant. Il n’appelle aucune API d’écriture du coffre, ne réécrit pas le Markdown et ne crée ni fichier compagnon ni data.json. L’installation manuelle des fichiers du plugin et les changements de configuration effectués par Obsidian sont distincts du tracé.

## Données locales

Les API [App.loadLocalStorage](https://docs.obsidian.md/Reference/TypeScript+API/App/loadLocalStorage) et [App.saveLocalStorage](https://docs.obsidian.md/Reference/TypeScript+API/App/saveLocalStorage) utilisent le stockage local de l’application, séparé par coffre. La clé contient le préfixe local-markdown-ink:v1: et le chemin relatif de la note. La valeur contient les coordonnées des traits, leur couleur et le type de tracé, la date de modification, la taille du fichier, la largeur et la hauteur de défilement du rendu et la taille de police. Aucun texte ni capture de la note. Le chemin et l’écriture manuscrite peuvent révéler des informations sensibles. Aucun chiffrement propre au plugin.

À la fin de chaque trait, le plugin réenregistre la série complète. Une erreur de stockage signalée interrompt le dessin avec un avertissement. Le quota est limité. Une différence de date, taille du fichier, largeur du rendu ou taille de police, ou des données invalides empêchent le chargement sans écraser les traits. La hauteur de défilement seule ne bloque plus la réouverture. Ce contrôle peut manquer un déplacement du contenu, notamment si un élément change de hauteur. Renommer ou supprimer la note laisse les données sous l’ancienne clé. La gomme retire des traits de la série sauvegardée. L’historique reste en mémoire pendant la séance de dessin. Pas de purge automatique. Une suppression des données de l’application peut perdre les traits.

## Réseau et sauvegardes

Le code du plugin ne déclenche aucune requête réseau et n’intègre ni télémétrie ni service de synchronisation. Il ne relance pas le rendu Markdown. Obsidian, les ressources distantes des notes, d’autres extensions et le système peuvent avoir leur propre activité. Le téléchargement des outils de développement et la CI ne font pas partie de l’exécution du plugin.

Les traits ne sont pas des fichiers à synchroniser avec le coffre. **L’inclusion du stockage local dans les sauvegardes ou transferts iPadOS est inconnue.** Aucune garantie d’exclusion ni de restauration. Le comportement réel du stockage et le trafic sur appareil restent à vérifier selon le [protocole](../README.md).
