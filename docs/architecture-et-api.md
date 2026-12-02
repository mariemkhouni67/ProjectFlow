# Architecture, API et Implémentation — ProjectFlow

## 1. Architecture Frontend (`client/src/`)
- **`context/AuthContext.jsx`** : gestion globale de la session utilisateur (`/api/auth/me`), connexion, déconnexion et mise à jour du profil en direct.
- **`services/api.js`** : client HTTP centralisé (`apiRequest`) pour `authService`, `projectService`, `taskService`, `employeeService`, `userService`, `statsService` et `activityLogService`.
- **`components/`** :
  - `Sidebar.jsx` & `Navbar.jsx` : navigation rétractable sur desktop, tiroir mobile, fil d'Ariane, recherche rapide et menu profil.
  - `StatCard.jsx` & `Charts.jsx` : cartes KPI et graphiques SVG temps réel (`DonutChart`, `PriorityBarChart`, `ProjectProgressList`).
  - Modales métier : `ProjectModal.jsx`, `DeleteConfirmModal.jsx`, `TaskModal.jsx`, `TaskDetailsModal.jsx`, `EmployeeModal.jsx`, `EmployeeDetailsModal.jsx`, `UserModal.jsx`, `Toast.jsx`.
- **`pages/`** : `Login.jsx`, `Dashboard.jsx`, `Projects.jsx`, `ProjectDetails.jsx`, `Tasks.jsx`, `Employees.jsx`, `Users.jsx`, `ActivityLogs.jsx`, `Statistics.jsx`, `Settings.jsx`.

---

## 2. Architecture Backend (`server/src/`)
- **`app.js` / `index.js`** : configuration Express, CORS, JSON parser, cookie-parser et montage des routes API.
- **`middlewares/auth.js`** :
  - `authenticate` : vérifie le jeton JWT (en-tête `Bearer` ou cookie `httpOnly`) et confirme que le compte est actif (`isActive === true`).
  - `authorizeRoles(...roles)` : vérifie l'appartenance du rôle utilisateur aux rôles autorisés.
- **`services/`** :
  - `projectStatusService.js` : calcul automatique du statut projet (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`), validation des dates d'échéance, synchronisation `ProjectMember`.
  - `activityLogService.js` : journalisation centralisée et transactionnelle (`recordActivity`) avec filtrage des clés sensibles (`sanitizeLogPayload`).
  - `statsService.js` : agrégation dynamique des statistiques, graphiques et activités récentes filtrées selon le rôle.

---

## 3. Référence des Endpoints API

| Module | Méthode & Route | Rôles autorisés | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/login` | Public | Connexion avec email/mot de passe, renvoie JWT + cookie, log `LOGIN` |
| **Auth** | `GET /api/auth/me` | Authentifié | Retourne le profil de l'utilisateur connecté |
| **Auth** | `PUT /api/auth/profile` | Authentifié | Met à jour `fullName` (et téléphone pour employé), log `UPDATE` |
| **Auth** | `PUT /api/auth/password` | Authentifié | Modifie le mot de passe après vérification bcrypt, log `UPDATE` (sans secret) |
| **Auth** | `POST /api/auth/logout` | Authentifié | Efface le cookie de session, log `LOGOUT` |
| **Projets** | `GET /api/projects` | Tous | Liste des projets selon périmètre du rôle |
| **Projets** | `GET /api/projects/:id` | Tous (périmètre) | Détails complets, membres (`ProjectMember`), progression et tâches |
| **Projets** | `POST /api/projects` | `PROJECT_MANAGER` | Création d'un projet (statut initial `NOT_STARTED`), log `CREATE` |
| **Projets** | `PUT /api/projects/:id` | `PROJECT_MANAGER` (propriétaire) | Modification d'un projet avec validation des dates, log `UPDATE` |
| **Projets** | `DELETE /api/projects/:id` | `PROJECT_MANAGER` (propriétaire) | Suppression si 0 tâche associée, log `DELETE` |
| **Tâches** | `GET /api/tasks` | Tous (périmètre) | Recherche, filtres (`projectId`, `assignedToId`, `status`, `priority`, `dueDate`, `overdue`) et tri |
| **Tâches** | `GET /api/tasks/:id` | Tous (périmètre) | Détails d'une tâche |
| **Tâches** | `POST /api/tasks` | `PROJECT_MANAGER` | Création d'une tâche, sync `ProjectMember`, recalcul statut projet, logs `CREATE` / `ASSIGN` |
| **Tâches** | `PUT /api/tasks/:id` | `PROJECT_MANAGER` / `EMPLOYEE` (statut seul) | Modification complète (PM) ou statut uniquement (Employé assigné), logs `UPDATE`/`STATUS_CHANGE`/`ASSIGN` |
| **Tâches** | `PATCH /api/tasks/:id/status` | `PROJECT_MANAGER` / `EMPLOYEE` (assigné) | Changement de statut + recalcul du statut projet, log `STATUS_CHANGE` |
| **Tâches** | `PATCH /api/tasks/:id/assign` | `PROJECT_MANAGER` (propriétaire) | Assignation/désassignation d'un employé + sync `ProjectMember`, log `ASSIGN` |
| **Tâches** | `PATCH /api/tasks/:id/priority` | `PROJECT_MANAGER` (propriétaire) | Modification de priorité, log `UPDATE` |
| **Tâches** | `DELETE /api/tasks/:id` | `PROJECT_MANAGER` (propriétaire) | Suppression et recalcul du statut projet, log `DELETE` |
| **Employés** | `GET /api/employees` | `ADMIN`, `PROJECT_MANAGER` | Annuaire des employés avec statistiques de charge |
| **Employés** | `GET /api/employees/:id` | `ADMIN`, `PROJECT_MANAGER` | Fiche employé et tâches assignées |
| **Employés** | `POST /api/employees` | `ADMIN` | Création d'un compte employé + fiche `Employee`, log `CREATE` |
| **Employés** | `PUT /api/employees/:id` | `ADMIN` | Modification de la fiche employé, log `UPDATE` |
| **Employés** | `DELETE /api/employees/:id` | `ADMIN` | Suppression si aucune tâche `IN_PROGRESS`, log `DELETE` |
| **Utilisateurs** | `GET /api/users` | `ADMIN` | Liste de tous les comptes utilisateurs |
| **Utilisateurs** | `POST /api/users` | `ADMIN` | Création d'un utilisateur avec rôle, log `CREATE` |
| **Utilisateurs** | `PUT /api/users/:id` | `ADMIN` | Modification d'un utilisateur et de son rôle, log `UPDATE` |
| **Utilisateurs** | `PATCH /api/users/:id/status` | `ADMIN` | Activation / désactivation d'un compte, log `UPDATE` |
| **Utilisateurs** | `DELETE /api/users/:id` | `ADMIN` | Suppression contrôlée d'un compte, log `DELETE` |
| **Stats** | `GET /api/stats/dashboard` | Tous (périmètre) | Statistiques, graphiques et activités récentes |
| **Audit** | `GET /api/activity-logs` | Tous (périmètre) | Consultation lecture seule de l'historique avec filtres (`actorId`, `action`, `entityType`, `startDate`, `endDate`, `search`) |
