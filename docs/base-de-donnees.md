# Documentation de la Base de Données — ProjectFlow

## 1. Choix technique
La persistance repose sur **SQLite** piloté par **Prisma ORM** (`server/prisma/schema.prisma`), avec migrations versionnées dans `server/prisma/migrations/`.

---

## 2. Modèle Relationnel

### Schéma Entité-Association

```mermaid
erDiagram
    User ||--o| Employee : "possède profil (1:0..1)"
    User ||--o{ Project : "dirige (createdById)"
    User ||--o{ Task : "est assigné à (assignedToId)"
    User ||--o{ ActivityLog : "déclenche (actorId)"
    Project ||--o{ Task : "contient (projectId)"
    Project ||--o{ ProjectMember : "regroupe"
    Employee ||--o{ ProjectMember : "participe"

    User {
        int id PK
        string fullName
        string email UK
        string password
        string role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    Employee {
        int id PK
        int userId FK,UK
        string phone
        string jobTitle
        string department
        datetime hireDate
        datetime createdAt
        datetime updatedAt
    }

    Project {
        int id PK
        string name UK
        string description
        datetime startDate
        datetime endDate
        string status
        int createdById FK
        datetime createdAt
        datetime updatedAt
    }

    ProjectMember {
        int id PK
        int projectId FK
        int employeeId FK
        datetime joinedAt
    }

    Task {
        int id PK
        string title
        string description
        string status
        string priority
        datetime dueDate
        datetime completedAt
        int projectId FK
        int assignedToId FK
        datetime createdAt
        datetime updatedAt
    }

    ActivityLog {
        int id PK
        int actorId FK
        string actorName
        string action
        string entityType
        int entityId
        int projectId
        string description
        string oldValues
        string newValues
        datetime createdAt
    }
```

---

## 3. Description des entités, attributs et contraintes

### 3.1 `User`
| Attribut | Type SQLite / Prisma | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Int` | **PK**, Auto-incrément | Identifiant unique du compte utilisateur |
| `fullName` | `String` | NOT NULL | Nom complet de l'utilisateur |
| `email` | `String` | **UNIQUE**, NOT NULL | Adresse email de connexion |
| `password` | `String` | NOT NULL | Empreinte bcrypt du mot de passe |
| `role` | `String` | Indexé, défaut `"EMPLOYEE"` | Rôle : `ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE` |
| `isActive` | `Boolean` | Indexé, défaut `true` | Activation du compte |
| `createdAt` | `DateTime` | Défaut `now()` | Date de création |
| `updatedAt` | `DateTime` | Auto-actualisé | Date de dernière modification |

### 3.2 `Employee`
| Attribut | Type SQLite / Prisma | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Int` | **PK**, Auto-incrément | Identifiant de la fiche employé |
| `userId` | `Int` | **FK** -> `User.id`, **UNIQUE**, `ON DELETE CASCADE` | Relation 1:1 obligatoire avec `User` |
| `phone` | `String?` | Nullable | Téléphone professionnel |
| `jobTitle` | `String?` | Nullable | Intitulé du poste |
| `department` | `String?` | Indexé, Nullable | Département / pôle |
| `hireDate` | `DateTime` | Défaut `now()` | Date d'embauche |
| `createdAt` | `DateTime` | Défaut `now()` | Date de création |
| `updatedAt` | `DateTime` | Auto-actualisé | Date de dernière modification |

### 3.3 `Project`
| Attribut | Type SQLite / Prisma | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Int` | **PK**, Auto-incrément | Identifiant du projet |
| `name` | `String` | **UNIQUE**, NOT NULL | Nom unique du projet |
| `description` | `String?` | Nullable | Description détaillée |
| `startDate` | `DateTime` | NOT NULL | Date de début |
| `endDate` | `DateTime` | NOT NULL | Date de fin (`>= startDate`) |
| `status` | `String` | Indexé, défaut `"NOT_STARTED"` | `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED` |
| `createdById` | `Int?` | **FK** -> `User.id`, `ON DELETE SET NULL`, Indexé | Chef de projet créateur |
| `createdAt` | `DateTime` | Défaut `now()` | Date de création |
| `updatedAt` | `DateTime` | Auto-actualisé | Date de dernière modification |

### 3.4 `ProjectMember`
| Attribut | Type SQLite / Prisma | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Int` | **PK**, Auto-incrément | Identifiant de participation |
| `projectId` | `Int` | **FK** -> `Project.id`, `ON DELETE CASCADE`, Indexé | Projet concerné |
| `employeeId` | `Int` | **FK** -> `Employee.id`, `ON DELETE CASCADE`, Indexé | Employé participant |
| `joinedAt` | `DateTime` | Défaut `now()` | Date d'affectation au projet |

Contrainte d'unicité composée : `@@unique([projectId, employeeId])`.

### 3.5 `Task`
| Attribut | Type SQLite / Prisma | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Int` | **PK**, Auto-incrément | Identifiant de la tâche |
| `title` | `String` | NOT NULL | Titre de la tâche |
| `description` | `String?` | Nullable | Description détaillée |
| `status` | `String` | Indexé, défaut `"NOT_STARTED"` | `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED` |
| `priority` | `String` | Indexé, défaut `"MEDIUM"` | `LOW`, `MEDIUM`, `HIGH` |
| `dueDate` | `DateTime` | Indexé, NOT NULL | Date d'échéance (`[startDate, endDate]`) |
| `completedAt` | `DateTime?` | Nullable | Horodatage de complétion |
| `projectId` | `Int` | **FK** -> `Project.id`, `ON DELETE RESTRICT`, Indexé | Projet parent obligatoire |
| `assignedToId` | `Int?` | **FK** -> `User.id`, `ON DELETE SET NULL`, Indexé | Employé assigné (optionnel) |
| `createdAt` | `DateTime` | Défaut `now()` | Date de création |
| `updatedAt` | `DateTime` | Auto-actualisé | Date de dernière modification |

### 3.6 `ActivityLog`
| Attribut | Type SQLite / Prisma | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Int` | **PK**, Auto-incrément | Identifiant du log d'audit |
| `actorId` | `Int?` | **FK** -> `User.id`, `ON DELETE SET NULL`, Indexé | Auteur de l'action (historique préservé si suppression utilisateur) |
| `actorName` | `String?` | Nullable | Nom capturé au moment de l'action |
| `action` | `String` | Indexé, NOT NULL | `CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `LOGOUT`, `ASSIGN`, `STATUS_CHANGE` |
| `entityType` | `String` | Indexé, NOT NULL | `USER`, `EMPLOYEE`, `PROJECT`, `TASK`, `AUTH` |
| `entityId` | `Int?` | Indexé, Nullable | Identifiant de l'entité ciblée |
| `projectId` | `Int?` | Indexé, Nullable | Contexte projet associé pour filtrage RBAC |
| `description` | `String` | NOT NULL | Libellé lisible de l'événement |
| `oldValues` | `String?` | JSON sérialisé (sans secrets) | Valeurs avant modification |
| `newValues` | `String?` | JSON sérialisé (sans secrets) | Valeurs après modification |
| `createdAt` | `DateTime` | Indexé, Défaut `now()` | Horodatage de l'événement |
