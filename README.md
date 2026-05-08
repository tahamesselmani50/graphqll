# TP REST, GraphQL et RxDB

Ce projet expose une API de gestion d'utilisateurs et de devices avec deux
approches complementaires :

- une API REST pour les operations CRUD classiques ;
- une API GraphQL pour interroger et modifier les memes donnees depuis un seul endpoint.

Les deux APIs utilisent la meme logique metier et la meme base RxDB. Un device
est toujours rattache a un utilisateur, et les devices d'un utilisateur sont
supprimes automatiquement lorsque cet utilisateur est supprime.

## Fonctionnalites

- Gestion CRUD des utilisateurs.
- Gestion CRUD des devices.
- Association entre un utilisateur et ses devices.
- Verification qu'un device ne peut pas etre cree sans utilisateur existant.
- Suppression automatique des devices lorsqu'un utilisateur est supprime.
- Partage de la logique metier entre REST et GraphQL.
- Organisation du projet par responsabilites : routes, resolvers, services,
  repositories et configuration de base de donnees.

## Prerequis

- Node.js installe sur la machine.
- npm disponible depuis le terminal.
- Postman pour tester manuellement les endpoints REST et GraphQL.

## Installation

Depuis la racine du projet :

```bash
npm.cmd install
```

## Demarrage

```bash
npm.cmd start
```

Le serveur demarre par defaut sur :

```text
http://localhost:5000
```

L'endpoint GraphQL est disponible sur :

```text
http://localhost:5000/graphql
```

## Scripts disponibles

```bash
npm.cmd start
```

Demarre le serveur Express.

```bash
npm.cmd run verify
```

Execute un scenario de verification automatique couvrant REST, GraphQL,
utilisateurs, devices, mises a jour, suppressions et suppression en cascade.

## Structure du projet

```text
.
|-- server.js
|-- scripts/
|   `-- verify.js
|-- src/
|   |-- app.js
|   |-- data/
|   |   |-- userRepository.js
|   |   `-- deviceRepository.js
|   |-- db/
|   |   `-- index.js
|   |-- graphql/
|   |   |-- schema.gql
|   |   `-- resolvers.js
|   |-- http/
|   |   |-- asyncHandler.js
|   |   `-- errorHandler.js
|   |-- routes/
|   |   |-- users.js
|   |   `-- devices.js
|   `-- services/
|       |-- userService.js
|       |-- deviceService.js
|       `-- errors.js
```

### Role des dossiers

- `src/routes` : routes REST Express.
- `src/graphql` : schema GraphQL et resolvers.
- `src/services` : logique metier partagee entre REST et GraphQL.
- `src/data` : acces aux collections RxDB.
- `src/db` : initialisation de la base RxDB et persistance.
- `src/http` : helpers HTTP et gestion des erreurs.
- `scripts/verify.js` : scenario de test automatique.

## Modele de donnees

### User

```text
id: String
name: String
email: String
password: String
devices: Device[]
```

### Device

```text
id: String
userId: String
name: String
type: laptop | smartphone | tablet | server
serialNumber: String
status: active | inactive | maintenance
```

## API REST

### Utilisateurs

| Methode | Endpoint | Description |
| --- | --- | --- |
| GET | `/users` | Liste tous les utilisateurs |
| GET | `/users/:id` | Recupere un utilisateur par id |
| POST | `/users` | Cree un utilisateur |
| PUT | `/users/:id` | Met a jour un utilisateur |
| DELETE | `/users/:id` | Supprime un utilisateur et ses devices |
| GET | `/users/:userId/devices` | Liste les devices d'un utilisateur |
| POST | `/users/:userId/devices` | Cree un device pour un utilisateur |

### Devices

| Methode | Endpoint | Description |
| --- | --- | --- |
| GET | `/devices` | Liste tous les devices |
| GET | `/devices/:id` | Recupere un device par id |
| POST | `/devices` | Cree un device |
| PUT | `/devices/:id` | Met a jour un device |
| DELETE | `/devices/:id` | Supprime un device |

## Exemples REST avec Postman

### Creer un utilisateur

```http
POST http://localhost:5000/users
Content-Type: application/json
```

```json
{
  "name": "Ali",
  "email": "ali@test.com",
  "password": "1234"
}
```

### Modifier un utilisateur

```http
PUT http://localhost:5000/users/USER_ID
Content-Type: application/json
```

```json
{
  "name": "Ali Updated",
  "email": "ali.updated@test.com",
  "password": "abcd"
}
```

### Creer un device pour un utilisateur

```http
POST http://localhost:5000/users/USER_ID/devices
Content-Type: application/json
```

```json
{
  "name": "PC Dell",
  "type": "laptop",
  "serialNumber": "SN-001",
  "status": "active"
}
```

### Tester qu'un device sans utilisateur est refuse

```http
POST http://localhost:5000/devices
Content-Type: application/json
```

```json
{
  "userId": "fake-user-id",
  "name": "Device Impossible",
  "type": "tablet",
  "serialNumber": "SN-404",
  "status": "active"
}
```

Resultat attendu : erreur `404`, car l'utilisateur n'existe pas.

## API GraphQL

Toutes les requetes GraphQL passent par :

```http
POST http://localhost:5000/graphql
```

Dans Postman, utiliser l'onglet `Body`, puis le mode `GraphQL`, ou bien le mode
`raw` avec le header `Content-Type: application/json`.

## Queries GraphQL

### Lister les utilisateurs

```graphql
query {
  users {
    id
    name
    email
    devices {
      id
      name
      type
      serialNumber
      status
    }
  }
}
```

### Recuperer un utilisateur par id

```graphql
query {
  user(id: "USER_ID") {
    id
    name
    email
    devices {
      id
      name
      status
    }
  }
}
```

### Lister les devices

```graphql
query {
  devices {
    id
    userId
    name
    type
    serialNumber
    status
  }
}
```

### Lister les devices d'un utilisateur

```graphql
query {
  devicesByUser(userId: "USER_ID") {
    id
    name
    type
    serialNumber
    status
  }
}
```

## Mutations GraphQL

### Creer un utilisateur

```graphql
mutation {
  addUser(name: "Nour", email: "nour@test.com", password: "1234") {
    id
    name
    email
  }
}
```

### Modifier un utilisateur

```graphql
mutation {
  updateUser(
    id: "USER_ID"
    name: "Nour Updated"
    email: "nour.updated@test.com"
    password: "abcd"
  ) {
    id
    name
    email
  }
}
```

### Supprimer un utilisateur

```graphql
mutation {
  deleteUser(id: "USER_ID")
}
```

### Creer un device

```graphql
mutation {
  addDevice(
    userId: "USER_ID"
    name: "Samsung Phone"
    type: smartphone
    serialNumber: "SN-002"
    status: maintenance
  ) {
    id
    userId
    name
    type
    serialNumber
    status
  }
}
```

### Modifier un device

```graphql
mutation {
  updateDevice(
    id: "DEVICE_ID"
    userId: "USER_ID"
    name: "Samsung Phone Updated"
    type: smartphone
    serialNumber: "SN-002"
    status: active
  ) {
    id
    userId
    name
    status
  }
}
```

### Supprimer un device

```graphql
mutation {
  deleteDevice(id: "DEVICE_ID")
}
```

## Scenario de test recommande

1. Creer deux utilisateurs avec REST : `POST /users`.
2. Verifier leur presence avec GraphQL : query `users`.
3. Creer un utilisateur avec GraphQL : mutation `addUser`.
4. Verifier sa presence avec REST : `GET /users`.
5. Modifier un utilisateur avec REST : `PUT /users/:id`.
6. Verifier la modification avec GraphQL : query `user`.
7. Creer un device avec REST : `POST /users/:userId/devices`.
8. Verifier l'association user-device avec GraphQL : query `user`.
9. Creer un device avec GraphQL : mutation `addDevice`.
10. Verifier sa presence avec REST : `GET /devices`.
11. Tester la creation d'un device avec un faux `userId`.
12. Supprimer un utilisateur : `DELETE /users/:id` ou mutation `deleteUser`.
13. Verifier que ses devices ont ete supprimes automatiquement.

## Regles metier

- `name`, `email` et `password` sont obligatoires pour un utilisateur.
- L'email d'un utilisateur doit etre unique.
- `userId`, `name`, `type`, `serialNumber` et `status` sont obligatoires pour un device.
- Le type d'un device doit etre l'une des valeurs suivantes :
  `laptop`, `smartphone`, `tablet`, `server`.
- Le status d'un device doit etre l'une des valeurs suivantes :
  `active`, `inactive`, `maintenance`.
- Le numero de serie d'un device doit etre unique.
- Un device ne peut pas etre cree si l'utilisateur associe n'existe pas.
- La suppression d'un utilisateur entraine la suppression de tous ses devices.

## Notes pour les tests

- Changer l'email lors de chaque creation d'utilisateur pour eviter l'erreur
  `Adresse email deja utilisee`.
- Changer le `serialNumber` lors de chaque creation de device pour eviter
  l'erreur `Le numero de serie est deja utilise`.
- Dans GraphQL, les valeurs enum comme `laptop`, `smartphone`, `active` ou
  `maintenance` s'ecrivent sans guillemets.
