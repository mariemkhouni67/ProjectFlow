# Product Backlog et Planification des Sprints — ProjectFlow

## 1. Product Backlog

| ID | Rôle | User Story | Priorité | Sprint | Critères d'acceptation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **US-01** | Utilisateur | En tant qu'utilisateur, je souhaite m'authentifier par email et mot de passe afin d'accéder de manière sécurisée à mon espace selon mon rôle. | Haute | Sprint 1 | Vérification bcrypt + JWT + cookie `httpOnly`, blocage si compte désactivé ou identifiants invalides, redirection vers le tableau de bord. |
| **US-02** | Utilisateur | En tant qu'utilisateur connecté, je souhaite me déconnecter et mettre à jour mon profil/mot de passe afin de sécuriser mon compte. | Moyenne | Sprint 1 | Déconnexion invalide le cookie/jeton local ; changement de mot de passe vérifie le mot de passe actuel côté serveur. |
| **US-03** | Administrateur | En tant qu'administrateur, je souhaite gérer les comptes utilisateurs et leurs rôles afin de contrôler les accès à la plateforme. | Haute | Sprint 2 | CRUD utilisateurs, attribution des rôles (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`), activation/désactivation de compte, protection contre l'auto-désactivation. |
| **US-04** | Administrateur | En tant qu'administrateur, je souhaite gérer les employés (ajout, modification, consultation, suppression) afin de maintenir l'annuaire des équipes à jour. | Haute | Sprint 2 | CRUD employé avec profil (poste, département, téléphone, embauche) ; suppression refusée si l'employé possède des tâches `En cours`. |
| **US-05** | Chef de projet | En tant que chef de projet, je souhaite créer, modifier et supprimer mes projets afin d'organiser le portefeuille d'activités de mon équipe. | Haute | Sprint 3 | Nom unique, `endDate >= startDate`, statut initial `Non commencé`, suppression bloquée si le projet possède au moins une tâche. |
| **US-06** | Chef de projet / Employé / Admin | En tant qu'acteur authentifié, je souhaite consulter la liste et les détails des projets autorisés pour mon rôle afin de suivre leur avancement. | Haute | Sprint 3 | L'employé ne voit que ses projets, le chef de projet voit ses projets, l'admin voit tous les projets ; la page détails affiche la progression % et les tâches associées. |
| **US-07** | Chef de projet | En tant que chef de projet, je souhaite créer, modifier, prioriser et supprimer des tâches dans mes projets afin de planifier le travail de l'équipe. | Haute | Sprint 4 | Projet parent obligatoire, priorité (`Faible`, `Moyenne`, `Haute`), échéance comprise entre `startDate` et `endDate` du projet, recalcul automatique du statut du projet. |
| **US-08** | Chef de projet | En tant que chef de projet, je souhaite assigner une tâche à un employé (de façon optionnelle) ou modifier l'assignation afin de répartir la charge de travail. | Haute | Sprint 4 | Assignation à 0 ou 1 employé actif existant ; rejet des employés inexistants ou désactivés ; synchronisation dans les membres du projet. |
| **US-09** | Employé | En tant qu'employé, je souhaite consulter mes tâches assignées et modifier leur statut afin de signaler l'avancement de mon travail. | Haute | Sprint 4 | L'employé ne voit que ses tâches ; il peut passer le statut à `Non commencée`, `En cours` ou `Terminée` mais ne peut modifier ni le titre, ni la priorité, ni les tâches d'autrui. |
| **US-10** | Utilisateur | En tant qu'utilisateur, je souhaite rechercher des tâches par titre, les filtrer (projet, employé, statut, priorité, échéance, retard) et les trier afin de retrouver rapidement une tâche. | Haute | Sprint 5 | Recherche et filtres combinables en temps réel, bouton de réinitialisation, tri croissant/décroissant, bascule vue Liste / vue Kanban. |
| **US-11** | Utilisateur | En tant qu'utilisateur, je souhaite consulter un tableau de bord avec des statistiques et graphiques temps réel afin d'évaluer la performance des projets. | Haute | Sprint 5 | KPIs dynamiques (total projets/tâches, terminées, en cours, non commencées, en retard), graphiques SVG, tâches nécessitant attention. |
| **US-12** | Équipe technique | En tant que développeur, je souhaite disposer de tests automatisés sur la logique métier et l'API afin de garantir la non-régression. | Haute | Sprint 5 | Suite `node --test` couvrant authentification, RBAC, règles métier projets/tâches/employés, calcul statut et statistiques. |

---

## 2. Planification des Sprints (Tous réalisés et vérifiés)

### Sprint 1 — Socle technique, Authentification et RBAC
- **Objectif :** Mettre en place l'architecture React + Express + Prisma/SQLite et sécuriser l'authentification des trois acteurs.
- **Tâches réalisées :**
  - Configuration Prisma (`schema.prisma`), migrations initiales et script de seed.
  - Endpoints `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`, `/api/auth/profile`, `/api/auth/password`.
  - Middlewares `authenticate` et `authorizeRoles`.
  - Page de connexion (`Login.jsx`), `AuthContext.jsx` et routage protégé.
- **Livrables :** Base SQLite fonctionnelle, connexion sécurisée par JWT/bcrypt, barre latérale filtrée par rôle.

### Sprint 2 — Gestion des Utilisateurs et des Employés
- **Objectif :** Permettre à l'Administrateur de gérer les comptes, les rôles et l'annuaire des employés.
- **Tâches réalisées :**
  - Extension du modèle avec `Employee` (1:1 avec `User`) et `User.isActive`.
  - Contrôleurs et routes `/api/users` et `/api/employees`.
  - Validation métier : blocage de suppression d'un employé ayant des tâches `En cours`.
  - Interfaces `Users.jsx`, `Employees.jsx`, `UserModal.jsx`, `EmployeeModal.jsx`, `EmployeeDetailsModal.jsx`.
- **Livrables :** Gestion complète des comptes, rôles et fiches employés avec consultation des tâches assignées.

### Sprint 3 — Gestion des Projets et Détails Projet
- **Objectif :** Implémenter le cycle complet des projets avec respect strict des contraintes métier.
- **Tâches réalisées :**
  - Contrôleur et routes `/api/projects` avec contrôle d'accès par rôle.
  - Validation de l'unicité du nom de projet, de la cohérence des dates et de l'interdiction de suppression si tâches > 0.
  - Page `Projects.jsx` avec recherche, filtre par statut et barre de progression.
  - Page détaillée `ProjectDetails.jsx` affichant progression %, membres et tâches associées.
- **Livrables :** Module Projets complet avec vue détaillée et contrôle d'accès serveur/client.

### Sprint 4 — Gestion des Tâches, Assignation et Calcul Automatique du Statut
- **Objectif :** Implémenter le module complet des tâches et l'automatisation du statut des projets.
- **Tâches réalisées :**
  - Ajout de `priority`, `dueDate` et `completedAt` sur `Task` via migration Prisma.
  - Service `projectStatusService.js` (`computeProjectStatus`, `recalculateProjectStatus`, `validateTaskDueDate`).
  - Contrôleur et routes `/api/tasks` (CRUD, `PATCH /api/tasks/:id/status`).
  - Interfaces `Tasks.jsx`, `TaskModal.jsx` et `TaskDetailsModal.jsx`.
- **Livrables :** Création/édition/suppression de tâches, assignation optionnelle, mise à jour de statut par l'employé, statut projet recalculé automatiquement.

### Sprint 5 — Recherche, Filtres, Tableau de Bord Analytique, UI 2026 et Tests
- **Objectif :** Finaliser l'expérience analytique, les filtres avancés, la qualité visuelle SaaS, la documentation académique et les tests unitaires.
- **Tâches réalisées :**
  - Recherche par titre, filtres multicritères (projet, employé, statut, priorité, échéance, retard), tri et vue Kanban/Liste dans `Tasks.jsx`.
  - Service `statsService.js` et pages `Dashboard.jsx` / `Statistics.jsx` avec graphiques SVG (`Charts.jsx`).
  - Interface responsive complète (sidebar rétractable, tiroir mobile, notifications Toast, `Settings.jsx`).
  - Rédaction de la suite de tests (`projectStatusService.test.js` et `api.integration.test.js`) et de la documentation (`docs/`).
- **Livrables :** Application complète testée, build frontend validé, 18 tests réussis, livrables académiques complets.

---

## 3. Definition of Done (DoD)
Une User Story est considérée comme terminée lorsque :
1. Les endpoints backend correspondants valident les données et vérifient les permissions par rôle.
2. Les données sont persistées en base SQLite via Prisma sans erreur.
3. L'interface React en français est responsive, reliée à l'API réelle et gère les états de chargement et d'erreur.
4. Les tests unitaires et d'intégration associés passent avec succès (`npm test`).
5. Le build de production frontend réussit sans erreur (`npm run build:client`).
