# ProjectFlow – Product Backlog, Planification des Sprints et Critères d'Acceptation

**Établissement :** Institut Supérieur des Sciences Appliquées et de Technologie de Kasserine (ISSAT Kasserine)  
**Filière :** 3ème année Génie Logiciel et Systèmes d'Information (3 GLSI)  
**Matière :** TP Software Development  
**Espace de dépôt :** Sprint, backlog et critères d'acceptation  
**Date :** Décembre 2026  

---

## 1. Présentation du projet

### 1.1 Nom du projet
**ProjectFlow – Plateforme de gestion de projets et de tâches**

### 1.2 Description et objectif
**ProjectFlow** est une application web full-stack de gestion de projets et de tâches destinée à une entreprise informatique. Elle repose sur une architecture découplée composée d'un frontend **React 19 + Vite + Tailwind CSS v4**, d'un backend **Node.js + Express** et d'une base de données relationnelle **SQLite** pilotée par **Prisma ORM**.

L'objectif principal est de centraliser le cycle de vie des projets, des tâches et des équipes au sein d'une plateforme unique, sécurisée et temps réel, tout en assurant une traçabilité automatique des opérations effectuées.

### 1.3 Problématique
Dans de nombreuses équipes techniques, le suivi de l'avancement des projets est freiné par la dispersion des informations entre fichiers isolés, tableaux manuels et échanges informels. Cette situation entraîne :
- un manque de visibilité immédiate sur les projets en cours, terminés ou en retard ;
- des difficultés à répartir la charge de travail entre les collaborateurs ;
- des risques d'erreurs de cohérence (dates d'échéance incompatibles, suppression accidentelle de projets actifs ou de fiches employés encore mobilisées) ;
- l'absence de contrôle d'accès structuré selon les responsabilités de chacun.

### 1.4 Utilisateurs concernés
Trois acteurs disposent de permissions strictement appliquées côté serveur (middlewares JWT et RBAC) et reflétées dans l'interface :

| Acteur | Rôle technique | Responsabilités dans ProjectFlow |
| :--- | :--- | :--- |
| **Administrateur** | `ADMIN` | Gère les comptes utilisateurs et leurs rôles, active/désactive les comptes, gère l'annuaire des employés (CRUD avec règle de protection sur les tâches en cours), consulte l'ensemble des projets, les tâches en lecture seule, les statistiques globales et l'historique complet d'activité. |
| **Chef de projet** | `PROJECT_MANAGER` | Crée, modifie, consulte et supprime (si vides) ses propres projets ; gère les membres participants ; crée, modifie, assigne, priorise et supprime les tâches de ses projets ; suit l'avancement et l'historique lié à ses projets. |
| **Employé** | `EMPLOYEE` | Consulte uniquement les projets auxquels il participe, consulte ses tâches assignées et leurs détails, met à jour exclusivement le statut de ses propres tâches (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`) et suit son tableau de bord personnel. |

### 1.5 Principales fonctionnalités (état réel du projet)
- **Authentification & Profil (`Login.jsx`, `Settings.jsx`)** : connexion sécurisée par email/mot de passe (`bcryptjs` + JWT + cookie `httpOnly`), blocage des comptes désactivés, modification du nom/téléphone et renouvellement du mot de passe.
- **Gestion des Utilisateurs & Employés (`Users.jsx`, `Employees.jsx`)** : gestion complète des comptes, attribution de rôles, profils employés (`jobTitle`, `department`, `phone`, `hireDate`), fiche détaillée des tâches assignées et blocage de suppression si tâches `IN_PROGRESS`.
- **Gestion des Projets (`Projects.jsx`, `ProjectDetails.jsx`)** : CRUD complet avec unicité du nom, validation des dates, affectation de membres (`ProjectMember`), barre de progression calculée et calcul automatique du statut (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`).
- **Gestion des Tâches (`Tasks.jsx`)** : vues **Liste** et **Kanban**, assignation optionnelle à un employé actif, priorités (`LOW`, `MEDIUM`, `HIGH`), validation de l'échéance dans la période du projet, recherche par titre, filtres multicritères et tri.
- **Tableau de bord & Statistiques (`Dashboard.jsx`, `Statistics.jsx`)** : indicateurs réels extraits de SQLite (projets totaux/terminés, tâches totales/terminées/en cours/non commencées/en retard), graphiques SVG et charge par employé.
- **Historique d'activité (`ActivityLogs.jsx`)** : journal d'audit immuable en lecture seule enregistrant automatiquement `CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `LOGOUT`, `ASSIGN` et `STATUS_CHANGE` sans exposer de secrets.
- **Évolutions prévues non encore développées** : export de rapports en PDF/CSV depuis l'interface web et notifications en temps réel / par email (statut `À faire` dans le Product Backlog).

---

## 2. Product Backlog

Le Product Backlog ci-dessous recense l'ensemble des exigences réelles du projet, estimées en **Story Points** (suite de Fibonacci) :

| ID | User Story | Description | Priorité | Story Points | Statut |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **US-01** | En tant qu'utilisateur, je veux m'authentifier avec mon email et mon mot de passe afin d'accéder de manière sécurisée à mon espace selon mon rôle. | Vérification des identifiants avec `bcryptjs`, génération d'un jeton JWT et cookie `httpOnly`, vérification de l'état actif (`isActive`). | Haute | 5 | Terminée |
| **US-02** | En tant qu'utilisateur connecté, je veux me déconnecter et modifier mon profil ou mon mot de passe afin de maintenir la sécurité de mon compte. | Déconnexion propre côté serveur/client et page Paramètres pour mettre à jour `fullName`, `phone` et mot de passe. | Moyenne | 3 | Terminée |
| **US-03** | En tant que système, je veux contrôler chaque route API par rôle (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`) afin d'empêcher tout accès non autorisé. | Middlewares `authenticate` et `authorizeRoles` appliqués sur toutes les routes protégées et filtrage des données par périmètre. | Haute | 5 | Terminée |
| **US-04** | En tant qu'administrateur, je veux créer, modifier, activer/désactiver et supprimer des comptes utilisateurs et attribuer leurs rôles afin de gérer les accès à la plateforme. | Interface d'administration des utilisateurs avec recherche, filtres par rôle/statut et protection contre l'auto-désactivation. | Haute | 5 | Terminée |
| **US-05** | En tant qu'administrateur, je veux gérer l'annuaire des employés (ajout, édition, consultation des tâches, suppression contrôlée) afin de suivre les ressources humaines. | Gestion des fiches `Employee` liées 1:1 à `User`, consultation de charge et blocage de suppression si tâches `IN_PROGRESS`. | Haute | 5 | Terminée |
| **US-06** | En tant qu'administrateur ou chef de projet, je veux consulter les employés et leur charge de travail afin de répartir efficacement les affectations. | Consultation de la liste des employés filtrable par département/statut et affichage détaillé de leurs tâches assignées. | Moyenne | 3 | Terminée |
| **US-07** | En tant que chef de projet, je veux créer, modifier et supprimer mes projets afin de piloter le portefeuille de mon équipe. | CRUD projets avec nom unique, dates cohérentes (`endDate >= startDate`), gestion des membres (`ProjectMember`) et blocage de suppression si tâches > 0. | Haute | 5 | Terminée |
| **US-08** | En tant que chef de projet, employé ou administrateur, je veux consulter la liste et la page détaillée des projets autorisés afin de suivre leur avancement. | Liste filtrable par nom/statut et vue détaillée affichant progression %, répartition des tâches, membres et liste des tâches. | Haute | 5 | Terminée |
| **US-09** | En tant que chef de projet, je veux que le statut d'un projet soit calculé automatiquement à partir de leurs tâches afin de garantir la fiabilité du suivi. | Calcul automatique (`NOT_STARTED` si vide ou aucune tâche démarrée, `IN_PROGRESS` si en cours/mixte, `COMPLETED` si toutes terminées). | Haute | 3 | Terminée |
| **US-10** | En tant que chef de projet, je veux créer, modifier et supprimer des tâches rattachées à mes projets avec priorité et date d'échéance afin de planifier le travail. | CRUD tâches sur les projets du chef de projet avec validation des bornes de date et mise à jour transactionnelle du statut projet. | Haute | 5 | Terminée |
| **US-11** | En tant que chef de projet, je veux assigner ou réassigner optionnellement une tâche à un employé actif afin d'attribuer les responsabilités. | Assignation à 0 ou 1 employé actif existant, rejet des employés inexistants/désactivés, ajout automatique dans `ProjectMember`. | Haute | 5 | Terminée |
| **US-12** | En tant qu'employé, je veux consulter mes tâches assignées et modifier uniquement leur statut afin de signaler l'avancement de mon travail. | Vue restreinte aux tâches assignées, changement de statut autorisé, blocage serveur sur priorité/assignation/suppression. | Haute | 5 | Terminée |
| **US-13** | En tant qu'utilisateur, je veux rechercher des tâches par titre, les filtrer selon plusieurs critères et les trier afin de retrouver rapidement une tâche. | Recherche textuelle, filtres (projet, employé, statut, priorité, échéance, en retard), réinitialisation, tri et bascule Liste / Kanban. | Haute | 5 | Terminée |
| **US-14** | En tant qu'utilisateur, je veux visualiser un tableau de bord et des graphiques calculés depuis la base de données afin d'analyser l'état réel des projets. | KPIs temps réel (projets, tâches, en retard, taux de complétion) et graphiques SVG scopés par rôle. | Haute | 5 | Terminée |
| **US-15** | En tant qu'utilisateur autorisé, je veux consulter l'historique automatique des activités afin d'assurer la traçabilité des opérations. | Journalisation transactionnelle dans `ActivityLog` (sans secrets) et page lecture seule avec filtres utilisateur, action, entité et dates. | Haute | 5 | Terminée |
| **US-16** | En tant qu'équipe technique, je veux disposer de tests unitaires et d'intégration automatisés afin de valider les règles métier et permissions. | Suite de 16 tests automatisés (`node --test`) couvrant services métier, middleware RBAC, API REST et journalisation. | Haute | 3 | Terminée |
| **US-17** | En tant que chef de projet ou administrateur, je veux exporter les statistiques et listes de tâches en PDF ou CSV afin de partager des rapports hors ligne. | Génération de fichiers téléchargeables depuis les écrans Statistiques et Projets. | Basse | 3 | À faire (non implémentée) |
| **US-18** | En tant qu'employé, je veux recevoir des notifications en temps réel lors d'une assignation d'une nouvelle tâche afin d'être informé immédiatement. | Système d'alertes temps réel (WebSockets / email) lors d'une assignation ou approche d'échéance. | Basse | 5 | À faire (non implémentée) |

**Total :** 18 User Stories (80 Story Points) — **16 User Stories livrées et testées (72 Story Points)** ; **2 User Stories prévues pour une phase ultérieure (8 Story Points)**.

---

## 3. Organisation des Sprints

Le développement s'organise en **5 Sprints réalisés** (de 2 semaines chacun) suivis d'un **Sprint 6 prévisionnel** pour les améliorations non encore développées.

### Sprint 1 : Socle technique, Authentification et Contrôle d'Accès (RBAC)
- **Objectif du Sprint :** Mettre en place l'architecture client/serveur, la base SQLite via Prisma et sécuriser la connexion des trois rôles.
- **Durée :** 2 semaines
- **User Stories sélectionnées :** `US-01`, `US-02`, `US-03` (13 Story Points)
- **Tâches à réaliser :**
  1. Configurer Express, CORS, cookies `httpOnly`, variables d'environnement et client Vite + Tailwind CSS.
  2. Définir le modèle initial `User` et configurer `bcryptjs` et `jsonwebtoken`.
  3. Implémenter `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`, `/api/auth/profile` et `/api/auth/password`.
  4. Implémenter les middlewares `authenticate` et `authorizeRoles`.
  5. Développer `Login.jsx`, `AuthContext.jsx`, `Settings.jsx` et le routage protégé.
- **Résultats attendus :** Connexion sécurisée fonctionnelle pour les 3 acteurs, session persistante et blocage des routes non autorisées. *(Statut : Livré et vérifié)*

### Sprint 2 : Gestion des Utilisateurs et des Employés
- **Objectif du Sprint :** Permettre à l'Administrateur de gérer les comptes, les rôles et l'annuaire des employés dans le respect des règles métier.
- **Durée :** 2 semaines
- **User Stories sélectionnées :** `US-04`, `US-05`, `US-06` (13 Story Points)
- **Tâches à réaliser :**
  1. Modéliser `Employee` en relation 1:1 avec `User` et ajouter `isActive` via migration Prisma.
  2. Développer `userController.js` et `employeeController.js` avec validation email/rôle et blocage de suppression si tâches `IN_PROGRESS`.
  3. Créer les pages `Users.jsx` et `Employees.jsx` ainsi que les modales `UserModal.jsx`, `EmployeeModal.jsx` et `EmployeeDetailsModal.jsx`.
- **Résultats attendus :** Administration complète des comptes et fiches employés avec protection des comptes en cours d'activité. *(Statut : Livré et vérifié)*

### Sprint 3 : Gestion des Projets, Membres et Détails Projet
- **Objectif du Sprint :** Implémenter le cycle complet de gestion des projets, l'affectation des membres et la vue détaillée d'avancement.
- **Durée :** 2 semaines
- **User Stories sélectionnées :** `US-07`, `US-08`, `US-09` (13 Story Points)
- **Tâches à réaliser :**
  1. Créer la table de jonction `ProjectMember` (contrainte unique `(projectId, employeeId)`).
  2. Implémenter `projectController.js` (unicité nom, validation `endDate >= startDate`, vérification propriétaire `createdById`, blocage suppression si tâches > 0).
  3. Implémenter `computeProjectStatus` et `recalculateProjectStatus` dans `projectStatusService.js`.
  4. Développer `Projects.jsx`, `ProjectDetails.jsx`, `ProjectModal.jsx` et `DeleteConfirmModal.jsx`.
- **Résultats attendus :** Création/édition/suppression contrôlée des projets et affichage détaillé avec progression en temps réel. *(Statut : Livré et vérifié)*

### Sprint 4 : Gestion des Tâches et Assignation aux Employés
- **Objectif du Sprint :** Offrir un module complet de gestion des tâches, de priorisation et d'assignation optionnelle avec synchronisation automatique du projet.
- **Durée :** 2 semaines
- **User Stories sélectionnées :** `US-10`, `US-11`, `US-12` (15 Story Points)
- **Tâches à réaliser :**
  1. Étendre `Task` (`priority`, `dueDate`, `completedAt`) via migration Prisma sans perte de données.
  2. Implémenter `taskController.js` (`createTask`, `updateTask`, `updateTaskStatus`, `assignTask`, `updateTaskPriority`, `deleteTask`).
  3. Valider la cohérence des dates d'échéance face aux bornes du projet et l'existence/activité de l'employé assigné.
  4. Développer `Tasks.jsx`, `TaskModal.jsx` et `TaskDetailsModal.jsx` avec changement de statut inline.
- **Résultats attendus :** Cycle complet des tâches avec recalcul automatique du statut du projet et permissions strictes pour l'employé. *(Statut : Livré et vérifié)*

### Sprint 5 : Recherche/Filtres, Tableau de Bord, Historique d'Activité et Tests
- **Objectif du Sprint :** Finaliser les outils d'analyse, la recherche multicritères, la journalisation d'audit et la batterie de tests automatisés.
- **Durée :** 2 semaines
- **User Stories sélectionnées :** `US-13`, `US-14`, `US-15`, `US-16` (18 Story Points)
- **Tâches à réaliser :**
  1. Ajouter la recherche par titre, les filtres combinables, le tri et la vue Kanban dans `Tasks.jsx`.
  2. Créer `statsService.js` et les graphiques SVG (`Charts.jsx`) pour `Dashboard.jsx` et `Statistics.jsx`.
  3. Créer le modèle `ActivityLog`, `activityLogService.js` (avec `sanitizeLogPayload`) et `ActivityLogs.jsx`.
  4. Écrire et exécuter les tests unitaires et d'intégration (`projectStatusService.test.js`, `api.integration.test.js`).
- **Résultats attendus :** Tableau de bord temps réel, audit complet immuable et 16/16 tests réussis. *(Statut : Livré et vérifié)*

### Sprint 6 (Prévisionnel – Non implémenté) : Exportation et Notifications
- **Objectif du Sprint :** Ajouter les fonctionnalités complémentaires hors périmètre initial (exports et notifications).
- **Durée estimée :** 1 semaine
- **User Stories sélectionnées :** `US-17`, `US-18` (8 Story Points) — *Statut : À faire*
- **Tâches prévues :**
  1. Ajouter des boutons d'export PDF/CSV sur les vues `Statistics.jsx` et `ProjectDetails.jsx`.
  2. Mettre en place un canal de notifications en temps réel lors des assignations de tâches.
- **Résultats attendus :** Partage hors ligne des rapports et alertes instantanées pour les employés.

---

## 4. Critères d'Acceptation

### US-01 — Authentification sécurisée
- **Étant donné que** je suis un utilisateur actif enregistré en base avec un mot de passe haché par bcrypt,
- **Lorsque** je saisis mon email et mon mot de passe valides sur la page de connexion et clique sur « Se connecter »,
- **Alors** le serveur renvoie HTTP `200`, génère un JWT + cookie `httpOnly`, enregistre un log `LOGIN` dans `ActivityLog` et affiche mon tableau de bord adapté à mon rôle.
- **Étant donné que** mon compte est désactivé (`isActive = false`) ou que le mot de passe est erroné,
- **Lorsque** je tente de me connecter,
- **Alors** l'accès est refusé (HTTP `403` ou `401`) avec un message d'erreur explicite en français et aucun jeton n'est délivré.

### US-03 — Contrôle d'accès par rôle (RBAC)
- **Étant donné que** je suis connecté en tant qu'Employé ou Administrateur,
- **Lorsque** j'envoie une requête `POST /api/projects` ou `POST /api/tasks`,
- **Alors** le middleware `authorizeRoles('PROJECT_MANAGER')` rejette la requête avec HTTP `403 Forbidden` sans modifier la base de données.

### US-04 — Gestion des comptes utilisateurs et rôles (Administrateur)
- **Étant donné que** je suis connecté en tant qu'Administrateur sur la page Utilisateurs,
- **Lorsque** je crée un utilisateur ou modifie le rôle d'un compte existant ou le désactive,
- **Alors** la modification est persistée dans `User`, journalisée dans `ActivityLog` (sans mot de passe) et prend effet immédiatement.
- **Étant donné que** je tente de désactiver ou supprimer mon propre compte administrateur,
- **Lorsque** je valide l'action,
- **Alors** le backend bloque l'opération avec HTTP `400` afin d'éviter toute perte d'accès administrateur.

### US-05 — Gestion et protection de suppression des employés
- **Étant donné que** je suis Administrateur et qu'un employé possède au moins une tâche au statut `IN_PROGRESS`,
- **Lorsque** je demande sa suppression (`DELETE /api/employees/:id`),
- **Alors** le backend refuse la suppression avec HTTP `400` et indique le nombre de tâches en cours bloquantes.
- **Étant donné que** l'employé n'a aucune tâche `IN_PROGRESS`,
- **Lorsque** je confirme sa suppression,
- **Alors** son compte est supprimé, les tâches terminées/non commencées conservent leur historique (`assignedToId = null`) et une entrée `DELETE` est ajoutée dans `ActivityLog`.

### US-07 & US-08 — Création, modification, détails et suppression de projet
- **Étant donné que** je suis Chef de projet,
- **Lorsque** je crée un projet avec un nom déjà utilisé (même avec une casse différente) ou une date de fin antérieure à la date de début,
- **Alors** le serveur rejette la création avec HTTP `400` et n'enregistre aucun log de création.
- **Étant donné que** je suis Chef de projet et qu'un de mes projets contient au moins une tâche,
- **Lorsque** je tente de le supprimer,
- **Alors** la suppression est bloquée (HTTP `400` + message de règle de sécurité dans l'interface) ; elle n'est autorisée que lorsque le projet possède `0` tâche.
- **Étant donné que** je suis un autre Chef de projet (`createdById` différent),
- **Lorsque** je tente de modifier ou supprimer ce projet,
- **Alors** le serveur renvoie HTTP `403 Forbidden`.

### US-09 — Calcul automatique du statut du projet
- **Étant donné que** un projet vient d'être créé sans tâche ou que toutes ses tâches sont `NOT_STARTED`,
- **Lorsque** son statut est recalculé,
- **Alors** le statut du projet vaut `NOT_STARTED` (il n'est jamais marqué `COMPLETED` lorsqu'il est vide).
- **Étant donné que** au moins une tâche passe à `IN_PROGRESS` (ou qu'un mélange `NOT_STARTED` / `COMPLETED` existe),
- **Lorsque** l'opération est validée,
- **Alors** le projet passe automatiquement à `IN_PROGRESS`.
- **Étant donné que** toutes les tâches d'un projet non vide passent à `COMPLETED`,
- **Lorsque** la dernière tâche est terminée,
- **Alors** le projet passe automatiquement à `COMPLETED`.

### US-10 & US-11 — Création de tâche, validation des dates et assignation
- **Étant donné que** je suis Chef de projet et que je crée une tâche,
- **Lorsque** je saisis une date d'échéance en dehors de l'intervalle `[startDate, endDate]` du projet ou sélectionne un employé inexistant/désactivé,
- **Alors** le backend rejette la requête avec HTTP `400` sans créer la tâche ni modifier le projet.
- **Étant donné que** les données sont valides avec ou sans employé assigné,
- **Lorsque** je valide le formulaire,
- **Alors** la tâche est enregistrée en transaction, l'employé assigné est ajouté à `ProjectMember` (si présent), le statut du projet est recalculé et les logs `CREATE` (et `ASSIGN` le cas échéant) sont enregistrés.

### US-12 — Mise à jour du statut par l'Employé
- **Étant donné que** je suis Employé et que je consulte mes tâches,
- **Lorsque** je change le statut d'une tâche qui m'est assignée vers `IN_PROGRESS` ou `COMPLETED`,
- **Alors** le statut et `completedAt` sont mis à jour, le statut du projet parent est recalculé et un log `STATUS_CHANGE` est créé.
- **Étant donné que** je tente de modifier la priorité, l'assignation ou la tâche d'un autre employé,
- **Alors** le backend refuse l'action avec HTTP `403 Forbidden`.

### US-13 — Recherche, filtres multicritères et tri des tâches
- **Étant donné que** je suis sur la page Tâches,
- **Lorsque** je saisis un mot-clé dans la recherche par titre et combine des filtres (projet, employé, statut, priorité, date d'échéance, retard) ou change le tri,
- **Alors** la liste (vue Tableau ou vue Kanban) se met à jour depuis l'API avec les tâches correspondantes, et le bouton « Réinitialiser » restaure l'ensemble de mes tâches visibles.

### US-14 & US-15 — Statistiques temps réel et historique d'activité
- **Étant donné que** j'accède au Tableau de bord ou à l'Historique d'activité,
- **Lorsque** les données sont chargées,
- **Alors** les compteurs, graphiques SVG et entrées d'audit reflètent exclusivement les données réelles de SQLite autorisées pour mon rôle, et aucune route ne permet de modifier ou supprimer un log d'audit.

---

## 5. Definition of Done (DoD)

Une User Story ou tâche est considérée comme **Terminée (Done)** uniquement lorsque toutes les conditions suivantes sont vérifiées :

1. **Fonctionnalité développée :** le code backend (routes, contrôleurs, services, validations Prisma) et le code frontend (pages, modales, appels API) sont entièrement implémentés sans code fictif ni page factice.
2. **Tests effectués :** les tests unitaires et d'intégration couvrant la logique métier et les restrictions de rôles sont écrits et exécutés avec succès (`npm test` : 16/16 réussis).
3. **Absence d'erreurs bloquantes :** le serveur démarre sans erreur, les requêtes retournent des codes HTTP cohérents (`200`, `201`, `400`, `401`, `403`, `404`) et le build de production frontend réussit (`npm run build:client`).
4. **Interface fonctionnelle :** l'interface est intégralement en français, ergonomique, responsive sur ordinateur, tablette et mobile, et affiche des retours clairs (états de chargement, erreurs, notifications Toast).
5. **Données correctement enregistrées :** toutes les créations, modifications et suppressions sont persistées durablement dans SQLite via Prisma (transactions atomiques) et enregistrées dans `ActivityLog` sans fuite de secrets.
6. **Fonctionnalité validée :** chaque règle de gestion et permission par rôle (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`) a été vérifiée de bout en bout.

---

## 6. Conclusion

L'analyse complète de **ProjectFlow** montre une cohérence forte entre les besoins fonctionnels du cahier des charges, la modélisation relationnelle SQLite/Prisma et l'implémentation réelle de l'application. Sur les **18 User Stories** identifiées dans le Product Backlog, **16 sont intégralement développées, testées et livrées** au travers de 5 Sprints structurés, garantissant la sécurité RBAC, l'automatisation des statuts projets et la traçabilité complète par journal d'audit. Les 2 User Stories complémentaires (`US-17` et `US-18`) sont clairement identifiées comme évolutions futures à réaliser lors d'un prochain cycle.
