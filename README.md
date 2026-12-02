# ProjectFlow – Plateforme de gestion de projets et de tâches

**Contexte académique :** Institut Supérieur des Sciences Appliquées et de Technologie de Kasserine (ISSAT Kasserine) — Filière **3 GLSI** — Matière : **TP Software Development**.

**ProjectFlow** est une application web complète de gestion de projets et de tâches conçue pour centraliser le suivi d'avancement des équipes informatiques avec contrôle d'accès basé sur les rôles (**Administrateur**, **Chef de projet**, **Employé**).

---

## 1. Architecture et Technologies

- **Frontend** : React 19, Vite, JavaScript (ESM), Tailwind CSS v4 (design SaaS moderne responsive, graphiques SVG temps réel).
- **Backend** : Node.js, Express, JavaScript (ESM), `bcryptjs`, `jsonwebtoken`, `cookie-parser`, CORS.
- **Base de données** : SQLite avec Prisma ORM (migrations versionnées dans `server/prisma/migrations/`).
- **Tests** : Node.js Test Runner (`node --test`) couvrant la logique métier et l'API REST sur base SQLite de test isolée.

---

## 2. Structure du Projet

```text
ProjectFlow/
├── client/                     # Frontend React + Vite + Tailwind CSS
│   └── src/
│       ├── components/         # Sidebar, Navbar, Charts, StatCard, Toast, Modales
│       ├── context/            # AuthContext (session JWT + profil)
│       ├── pages/              # Login, Dashboard, Projects, ProjectDetails, Tasks, Employees, Users, Statistics, Settings
│       ├── services/           # Couche d'appels API REST (api.js)
│       └── utils/              # Formatters et styles de badges
├── server/                     # Backend Express + Prisma + SQLite
│   ├── prisma/
│   │   ├── migrations/         # Migrations SQLite Prisma
│   │   ├── schema.prisma       # Modèles User, Employee, Project, Task
│   │   ├── seed.js             # Données initiales et comptes de démo
│   │   └── dev.db              # Base de données SQLite locale
│   ├── src/
│   │   ├── controllers/        # auth, project, task, employee, user, stats
│   │   ├── middlewares/        # authenticate & authorizeRoles (RBAC)
│   │   ├── routes/             # Routes REST /api/*
│   │   ├── services/           # projectStatusService & statsService
│   │   ├── utils/              # jwt.js
│   │   ├── app.js              # Configuration Express
│   │   └── index.js            # Démarrage du serveur HTTP
│   └── tests/                  # Tests unitaires et d'intégration (node --test)
├── docs/                       # Livrables académiques complets
│   ├── cahier-des-charges.md
│   ├── base-de-donnees.md
│   ├── backlog-et-sprints.md
│   ├── architecture-et-api.md
│   └── uml/                    # 4 diagrammes UML (.puml + .svg + README.md)
└── package.json
```

---

## 3. Comptes de Démonstration

| Rôle | Nom | Email | Mot de passe | Périmètre principal |
| :--- | :--- | :--- | :--- | :--- |
| **Administrateur** | Sophie Martin | `admin@projectflow.com` | `Admin123!` | Gestion des employés, gestion des comptes & rôles, consultation des projets/tâches et statistiques globales. |
| **Chef de projet** | Alexandre Dubois | `chef@projectflow.com` | `Chef123!` | Création/modification/suppression de projets (si vides), gestion des tâches, assignation, priorités, filtres et suivi. |
| **Employé** | Camille Bernard | `employe@projectflow.com` | `Employe123!` | Consultation des projets auxquels il participe, consultation et mise à jour du statut de ses tâches assignées. |

Comptes employés supplémentaires initialisés par le seed : `lucas.moreau@projectflow.com` et `nadia.benali@projectflow.com` (mot de passe : `Employe123!`).

---

## 4. Installation, Migrations et Exécution

### Prérequis
- **Node.js** v18+ (testé avec Node.js v24) et **npm**.

### 1. Installer les dépendances (si nécessaire)
```bash
npm run install:all
```

### 2. Appliquer les migrations Prisma et remplir la base de données
Depuis le dossier `server` :
```bash
cd server
npx prisma generate
npx prisma migrate deploy
npm run seed
```

### 3. Démarrer le Backend et le Frontend
- **Terminal 1 — Serveur API Express** (`http://localhost:5000`) :
  ```bash
  npm run server
  ```
- **Terminal 2 — Client React Vite** (`http://localhost:5173`) :
  ```bash
  npm run client
  ```

Ouvrez ensuite **[http://localhost:5173](http://localhost:5173)** dans votre navigateur.

---

## 5. Exécution des Tests et Build

### Lancer les tests unitaires et d'intégration
```bash
npm test
```
*(Exécute `node --test tests/*.test.js` dans `server/` sur une base SQLite temporaire isolée).*

### Compiler le build de production frontend
```bash
npm run build:client
```

---

## 6. Livrables Académiques (`docs/`)

- [Cahier des charges complet](./docs/cahier-des-charges.md)
- [Documentation de la base de données](./docs/base-de-donnees.md)
- [Product Backlog & Planification des Sprints](./docs/backlog-et-sprints.md)
- [Architecture technique, API & Tests](./docs/architecture-et-api.md)
- [Diagrammes UML (.puml & .svg)](./docs/uml/README.md) :
  1. Diagramme général de cas d'utilisation
  2. Diagramme détaillé : Gérer les projets
  3. Diagramme de séquence : Créer une tâche
  4. Diagramme de classes du système
