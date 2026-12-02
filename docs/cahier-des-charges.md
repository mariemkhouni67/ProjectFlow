# Cahier des Charges — ProjectFlow

**Projet :** ProjectFlow – Plateforme de gestion de projets et de tâches  
**Établissement :** Institut Supérieur des Sciences Appliquées et de Technologie de Kasserine (ISSAT Kasserine)  
**Filière :** 3ème année Génie Logiciel et Systèmes d'Information (3 GLSI)  
**Matière :** TP Software Development  

---

## 1. Présentation du contexte

Une entreprise informatique souhaite moderniser l'organisation interne de ses équipes techniques et améliorer le suivi d'avancement de ses différents projets logiciels. Jusqu'à présent, les informations relatives aux projets, aux tâches assignées et aux collaborateurs étaient dispersées dans plusieurs outils non centralisés (feuilles de calcul, échanges informels, documents isolés).

La plateforme web **ProjectFlow** répond à ce besoin en centralisant l'ensemble du cycle de vie des projets et des tâches, tout en offrant à chaque acteur (Administrateur, Chef de projet, Employé) une interface dédiée et sécurisée.

---

## 2. Problématique

La dispersion des données entraîne plusieurs difficultés opérationnelles :
- Manque de visibilité en temps réel sur l'état d'avancement réel des projets et des tâches.
- Difficulté à identifier rapidement les tâches en retard ou prioritaires.
- Absence de contrôle rigoureux des affectations (surcharge de certains employés, tâches orphelines ou échéances incohérentes avec le calendrier du projet).
- Risque d'incohérence ou de suppression accidentelle de données critiques (suppression d'un projet actif ou d'un employé ayant des tâches en cours).
- Absence de séparation claire des responsabilités entre administration, pilotage de projet et exécution des tâches.

---

## 3. Objectifs du projet

- Centraliser la gestion des projets, des tâches et des employés dans une base de données relationnelle unique.
- Mettre en place un contrôle d'accès strict basé sur les rôles (**RBAC**) côté serveur et côté interface.
- Automatiser le calcul du statut des projets à partir de l'avancement réel de leurs tâches.
- Offrir des capacités avancées de recherche, filtrage multicritères et tri sur les tâches.
- Fournir un tableau de bord analytique alimenté en temps réel par des indicateurs et graphiques fiables.
- Garantir la fiabilité métier par des validations backend strictes et des tests unitaires et d'intégration.

---

## 4. Périmètre fonctionnel

Le système couvre cinq modules principaux :
1. **Authentification & Sécurité** : connexion par email/mot de passe, session persistante JWT + cookie `httpOnly`, gestion du profil personnel et renouvellement du mot de passe.
2. **Gestion des Utilisateurs & Employés** : annuaire des collaborateurs, création/modification/suppression contrôlée des fiches employés, attribution des rôles et activation/désactivation des comptes.
3. **Gestion des Projets** : cycle CRUD complet, consultation détaillée avec progression en pourcentage, affectation des membres et suppression conditionnelle.
4. **Gestion des Tâches** : création, modification, assignation optionnelle, priorisation, suivi de statut (vue Liste et vue Kanban), recherche par titre, filtres combinables et tri.
5. **Tableau de Bord & Statistiques** : indicateurs globaux ou filtrés selon le rôle, graphiques de répartition et suivi des tâches en retard.

---

## 5. Acteurs et leurs responsabilités

| Acteur | Rôle système | Responsabilités principales |
| :--- | :--- | :--- |
| **Administrateur** | `ADMIN` | Se connecter/déconnecter, gérer les employés (CRUD), gérer les comptes utilisateurs et leurs rôles, activer/désactiver les accès, consulter les projets et les statistiques globales du système. |
| **Chef de projet** | `PROJECT_MANAGER` | Se connecter/déconnecter, créer, modifier, consulter et supprimer ses projets (si vides), créer, modifier, supprimer et assigner des tâches sur ses projets, ajuster les priorités, filtrer/trier et suivre l'avancement global. |
| **Employé** | `EMPLOYEE` | Se connecter/déconnecter, consulter uniquement les projets auxquels il participe, consulter ses tâches assignées et leurs détails, modifier uniquement le statut de ses propres tâches. |

---

## 6. Besoins fonctionnels

### 6.1 Gestion de l'authentification et des comptes
- Authentification sécurisée avec vérification du statut actif du compte.
- Déconnexion sécurisée avec suppression du cookie de session.
- Modification du profil personnel et changement de mot de passe.

### 6.2 Gestion des utilisateurs et des employés (Administrateur)
- Lister, rechercher et filtrer les utilisateurs par rôle et statut (Actif / Désactivé).
- Créer un utilisateur, modifier son rôle (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`), activer ou désactiver son compte.
- Ajouter un employé avec poste, département, téléphone et date d'embauche.
- Consulter la fiche d'un employé avec la liste de ses tâches assignées et sa charge de travail.
- Supprimer un employé uniquement s'il n'a aucune tâche avec le statut `En cours`.

### 6.3 Gestion des projets
- Créer un projet avec nom unique, description, date de début, date de fin et membres optionnels.
- Consulter la liste des projets avec recherche textuelle et filtre par statut.
- Consulter la page détaillée d'un projet (progression %, répartition des statuts, membres, tâches associées).
- Modifier un projet tout en vérifiant la cohérence des dates vis-à-vis des tâches existantes.
- Supprimer un projet uniquement s'il ne contient aucune tâche associée.

### 6.4 Gestion des tâches
- Créer une tâche rattachée à un projet, avec titre, description, priorité (`Faible`, `Moyenne`, `Haute`), statut (`Non commencée`, `En cours`, `Terminée`), date d'échéance et employé assigné optionnel.
- Modifier une tâche ou la réassigner à un autre employé actif.
- Modifier le statut d'une tâche (employé assigné ou chef de projet propriétaire).
- Supprimer une tâche (chef de projet propriétaire).
- Rechercher une tâche par titre, filtrer par projet, employé, statut, priorité, date d'échéance ou retard, et trier par échéance, priorité, statut, titre ou date de création.

### 6.5 Tableau de bord et statistiques
- Calculer dynamiquement depuis la base : nombre total de projets, projets terminés, total des tâches, tâches terminées, tâches en cours, tâches non commencées et tâches en retard.
- Afficher des graphiques de répartition (statuts et priorités), l'avancement par projet et la charge par employé.

---

## 7. Besoins non fonctionnels

- **Sécurité** : hachage des mots de passe avec `bcryptjs`, jetons JWT signés avec clé secrète en variable d'environnement, cookies `httpOnly`, protection systématique des routes API par vérification d'identité et de rôle, non-exposition des empreintes de mots de passe.
- **Ergonomie & Design** : interface SaaS moderne en français, thème clair épuré, responsive sur ordinateur, tablette et mobile, retours visuels immédiats (états de chargement, erreurs explicites, notifications de succès).
- **Maintenabilité** : architecture modulaire séparant routes, contrôleurs, services métier et middlewares côté backend, et composants/pages/services réutilisables côté frontend.
- **Fiabilité & Intégrité** : transactions Prisma lors des opérations impactant le statut des projets, contraintes d'unicité et clés étrangères en base SQLite.

---

## 8. Règles de gestion

1. **RG1** : Une tâche appartient obligatoirement à exactement un projet.
2. **RG2** : Un projet peut contenir zéro, une ou plusieurs tâches.
3. **RG3** : Une tâche peut être assignée à zéro ou un employé.
4. **RG4** : Un employé peut avoir plusieurs tâches assignées.
5. **RG5** : Une tâche ne peut pas être assignée à un employé inexistant ou désactivé.
6. **RG6** : Une tâche achevée doit porter le statut `"Terminée"` (avec horodatage `completedAt`).
7. **RG7** : La date d'échéance d'une tâche doit être comprise entre la date de début et la date de fin du projet associé (`startDate <= dueDate <= endDate`).
8. **RG8** : Un employé ne peut pas être supprimé s'il possède encore au moins une tâche au statut `"En cours"`.
9. **RG9** : Un projet ne peut pas être supprimé s'il contient au moins une tâche associée.
10. **RG10** : Le nom d'un projet doit être unique (contrôle insensible à la casse + contrainte unique en base).
11. **RG11** : Le statut d'un projet est calculé automatiquement selon l'état de ses tâches :
    - `"Non commencé"` : aucune tâche n'a démarré (projet sans tâche ou toutes les tâches sont `"Non commencée"`).
    - `"En cours"` : au moins une tâche est `"En cours"` (ou avancement intermédiaire entre `"Non commencée"` et `"Terminée"`).
    - `"Terminé"` : le projet contient au moins une tâche et toutes ses tâches sont `"Terminée"`.

---

## 9. Contraintes techniques

- **Frontend** : React 19, Vite, JavaScript (ESM), Tailwind CSS v4.
- **Backend** : Node.js, Express, JavaScript (ESM).
- **Base de données** : SQLite avec Prisma ORM (migrations versionnées).
- **Tests** : Node.js Test Runner (`node --test`) avec base SQLite de test isolée.

---

## 10. Architecture générale

L'application suit une architecture client-serveur découplée (REST API) :
- Le **client React** communique via `fetch` avec l'API Express (`/api/*`) en transmettant le jeton JWT (`Authorization: Bearer ...` et cookie `httpOnly`).
- Le **serveur Express** expose les routeurs (`/api/auth`, `/api/projects`, `/api/tasks`, `/api/employees`, `/api/users`, `/api/stats`) protégés par les middlewares `authenticate` et `authorizeRoles`, puis délègue la logique métier aux contrôleurs et services (`projectStatusService`, `statsService`) qui interrogent SQLite via Prisma Client.

---

## 11. Modèle de données (synthèse)

Le modèle relationnel repose sur quatre entités principales :
- **User** (`id`, `email`, `password`, `name`, `role`, `isActive`, `createdAt`, `updatedAt`)
- **Employee** (`id`, `userId`, `position`, `department`, `phone`, `hireDate`, `createdAt`, `updatedAt`)
- **Project** (`id`, `name`, `description`, `startDate`, `endDate`, `status`, `createdById`, `createdAt`, `updatedAt`)
- **Task** (`id`, `title`, `description`, `status`, `priority`, `dueDate`, `completedAt`, `projectId`, `assignedToId`, `createdAt`, `updatedAt`)

La description détaillée, les clés et les cardinalités sont présentées dans [base-de-donnees.md](./base-de-donnees.md).

---

## 12. Conclusion

**ProjectFlow** fournit une solution complète, sécurisée et ergonomique répondant aux exigences fonctionnelles et académiques du TP. L'application assure la traçabilité des projets et des tâches, automatise les règles de cohérence métier et offre aux équipes un outil de pilotage fiable.
