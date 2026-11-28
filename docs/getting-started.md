# Démarrer Exon Bot

Exon Bot répond à `/ping` et affiche les commandes disponibles avec `/help`.

## Configurer Discord

Installe Node.js 24 ou utilise une version compatible avec les dépendances du projet. Crée une application et un bot dans le portail développeur Discord, puis installe l’application sur un serveur avec les scopes `bot` et `applications.commands`.

Renseigne ces variables dans ton fichier local `.env` ou dans l’environnement du processus.

| Variable                 | Usage                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`          | Jeton du bot, requis pour la connexion et l’enregistrement.                                  |
| `DISCORD_APPLICATION_ID` | Identifiant de l’application, requis pour l’enregistrement des commandes.                    |
| `DISCORD_GUILD_ID`       | Identifiant facultatif du serveur de test. Sans cette variable, l’enregistrement est global. |

## Lancer et vérifier

```sh
npm install
npm run check
npm run commands:register
npm start
```

La commande d’enregistrement remplace la liste des commandes de l’application dans le périmètre choisi. Relance-la après une modification des noms ou descriptions de commandes. Lance `/ping` dans Discord après le démarrage pour vérifier la connexion.

## Organisation

`src/core/` contient le démarrage et le routage des interactions. `src/config/` lit l’environnement, `src/modules/` fournit les commandes et `src/integrations/` encapsule Discord. `scripts/` contient l’enregistrement des commandes, `tests/` les tests et `tools/norminette/` les règles de contrôle du projet.
