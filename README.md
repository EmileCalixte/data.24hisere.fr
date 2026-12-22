<div align="center">
    <img src="https://www.24hisere.fr/data/images/logo/24hisere.svg" height="250">
</div>

# Les 24 Heures de l'Isère - Suivi en direct

Une application web de suivi en direct des performances des coureurs, réalisée avec [React](https://reactjs.org/) et [NestJS](https://nestjs.com/).

## Mise en route

### Installation des dépendances

```sh
pnpm install
```

### Lancement de l'environnement de développement

```sh
docker compose up -d
pnpm dev
```

### Configuration

#### Backend (API)

Créez le fichier `apps/backend/.env` à partir du modèle `apps/backend/.env.default` et renseignez-y les paramètres relatifs à l'environnement d'exécution.

#### Frontend

Si besoin, créez un fichier `apps/frontend/.env.development.local` à partir du fichier `apps/frontend/.env.development` et renseignez-y les valeurs souhaitées.

### Accès

- Application frontend : [http://localhost:3000](http://localhost:3000)
- API : [http://localhost:8000](http://localhost:8000)
- Fichiers statiques : [http://localhost:8081](http://localhost:8081)
- PHPMyAdmin : [http://localhost:8080](http://localhost:8080)
- Umami : [http://localhost:9000](http://localhost:9000) (utilisateur `admin` - mot de passe : `umami`)

### Base de données

L'application utilise une base de données MySQL/MariaDB.

Identifiants du serveur MariaDB du container docker `database` :
- Utilisateur : `admin`
- Mot de passe : `admin`
- Nom de la base de données : `live`

Un jeu de données est chargé automatiquement lors du lancement du docker-compose à partir du/des fichiers SQL contenus dans le répertoire `/sql/app`.

La commande suivante permet de créer une migration à partir de la structure de données définie dans `apps/backend/drizzle/schema.ts` :

```sh
pnpm backend createmigration <nom migration>
```

La commande suivante permet d'exécuter les migrations pour mettre à jour la structure de la base de données :

```sh
pnpm backend migrate
```

## Import des données

### Import des passages

TODO (documenter la task nest)

## Utilisateurs

Il est nécessaire d'être connecté sur un compte d'utilisateur pour accéder à certaines informations et effectuer certaines opérations.

Un utilisateur est inclut dans les données chargées par défaut depuis le répertoire `/sql` :

- Nom d'utilisateur : `Admin`
- Mot de passe : `admin`

### Créer un utilisateur

```sh
pnpm backend create-user
```

### Modifier le mot de passe d'un utilisateur

```sh
pnpm backend update-password
```

## Tests

### Tests unitaires

```sh
pnpm test
```

### Tests end-to-end (Playwright)

D'abord, installer les dépendances nécessaires à Playwright :

```sh
pnpm test:e2e:install
```

Ensuite les tests peuvent être lancés :

```sh
# Lancer les tests e2e en headless
pnpm test:e2e

# Afficher le rapport
pnpm test:e2e:report
```

Ou lancer l'UI Playwright :

```sh
pnpm test:e2e:ui
```

Les tests `authenticated` modifient des données visibles sur les pages publiques : ils ne démarrent qu'une fois tous les tests `unauthenticated` réussis. Les tests `globalSettings` modifient des réglages qui affectent toute l'application : ils s'exécutent un par un, après tous les autres.

Pour lancer seulement certains tests `authenticated` ou `globalSettings` :

```sh
# Enregistrer la session admin (à relancer quand elle a expiré)
pnpm test:e2e --project=setup

pnpm test:e2e visibility --no-deps
```

> Note : Les tests e2e nécessitent que la base de données soit lancée. Playwright démarre lui-même un backend (port 8001) branché sur la base `live_test` et un frontend (port 3001), ce qui permet de lancer les tests en parallèle des serveurs de dev sans toucher à la base `live`.

Pour réinitialiser la base `live_test` à partir de `sql/app/01-test.sql` (par exemple si des tests ont laissé des données) :

```sh
pnpm test:e2e:reset-db
```

## Installation en production (Docker Compose)

1. Copier `.env.prod.example` et renseigner les valeurs (ou via l'interface de gestion des variables d'environnement de votre hébergeur, le cas échéant)
2. Construire et démarrer les services
   ```bash
   docker compose -f compose.prod.yml --env-file .env.prod up -d --build
   ```
3. La base de données démarre vide. Exécuter les migrations puis créer un premier utilisateur :
   ```bash
   docker compose -f compose.prod.yml --env-file .env.prod run --rm backend node dist/src/cli.js migrate
   docker compose -f compose.prod.yml --env-file .env.prod run --rm backend node dist/src/cli.js create-user
   ```
   Les autres commandes CLI (`update-user-password`, `anonymize-runners`, `seed-duv-runner-ids`, `import-passages-csv`) s'exécutent de la même façon.

### Mise à jour

```bash
git pull
docker compose -f compose.prod.yml --env-file .env.prod up -d --build
docker compose -f compose.prod.yml --env-file .env.prod run --rm backend node dist/src/cli.js migrate
```

### Tâche d'import des passages

Le backend exécute en interne (pas de cron système à configurer) une tâche planifiée qui importe périodiquement les passages depuis les sources configurées (`IMPORT_PASSAGES_TASK_CRON`, voir `src/tasks/importPassages.service.ts`).
