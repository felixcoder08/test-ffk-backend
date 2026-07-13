# API de gestion d'utilisateurs

API NodeJS/TypeScript : génération d'utilisateurs fictifs, import en base, authentification JWT et consultation de profils selon les rôles.

## Stack

- NestJS (plateforme Express) + TypeScript
- Prisma avec SQLite (aucune installation de base requise, un fichier suffit)
- JWT via @nestjs/jwt, mots de passe hachés avec bcryptjs
- Swagger pour la doc API
- Jest + Supertest pour les tests

## Prérequis

- Node.js 20 ou plus
- npm

## Installation et démarrage

```bash
npm install

cp .env.example .env
# renseigner JWT_SECRET avec une valeur forte

npx prisma migrate dev

npm run start        # ou npm run start:dev pour le mode watch
```

L'API tourne sur http://localhost:9090.
La doc Swagger est sur http://localhost:9090/api/docs.

## Endpoints

| Méthode | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/users/generate?count=N` | non | Génère N utilisateurs fictifs, la réponse se télécharge en JSON |
| POST | `/api/users/batch` | non | Importe un fichier JSON (multipart, champ `file`), retourne `{ total, imported, notImported }` |
| POST | `/api/auth` | non | Login par username ou email, retourne `{ accessToken }` |
| GET | `/api/users/me` | JWT | Profil de l'utilisateur connecté |
| GET | `/api/users/{username}` | JWT | Un admin peut voir tous les profils, un user seulement le sien |

Exemple de flux complet :

```bash
curl -OJ "http://localhost:9090/api/users/generate?count=10"

curl -X POST http://localhost:9090/api/users/batch -F "file=@users-<timestamp>.json"

curl -X POST http://localhost:9090/api/auth \
  -H "Content-Type: application/json" \
  -d '{"username":"<username-ou-email>","password":"<password>"}'

curl http://localhost:9090/api/users/me -H "Authorization: Bearer <accessToken>"
```

## Tests

```bash
npm test          # tests unitaires
npm run test:e2e  # tests http
```

## Choix techniques

- SQLite pour que le projet se lance sans rien installer. Prisma permet de passer sur PostgreSQL en changeant le provider.
- Les ids utilisateurs sont des UUID plutôt que des entiers auto-incrémentés, pour ne pas exposer le volume ou l'ordre d'inscription dans les réponses.
- Les doublons d'import sont détectés par les contraintes uniques de la base (email et username) plutôt que par une requête préalable, ce qui évite les problèmes de concurrence. Un enregistrement en doublon ou invalide est compté comme non importé sans interrompre le lot.
- Le message d'erreur du login est le même que le compte existe ou non, pour ne pas permettre d'énumérer les comptes.
- Le mot de passe, même haché, n'est jamais renvoyé par l'API.
- Guard JWT maison plutôt que Passport : le besoin se limite à vérifier un Bearer token.
- `count` est borné entre 1 et 1000 sur la génération.
