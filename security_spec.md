# Spécification de Sécurité Firestore — PharmaChimie Studio

## 1. Invariants des Données
1. Chaque document `/experiments/{experimentId}` appartient exclusivement à `ownerId` (`ownerId == request.auth.uid`), sauf lecture/suppression par un administrateur vérifié (`isAdmin()`).
2. Toutes les écritures exigent un utilisateur authentifié avec courriel vérifié (`request.auth.token.email_verified == true`).
3. Aucun champ inconnu (« ghost field ») n'est toléré (`hasAll` + `hasOnly` à la création, `affectedKeys().hasOnly(...)` à la mise à jour).
4. Les champs `ownerId`, `module`, `timestamp` et `createdAt` sont immuables après création.
5. `createdAt` et `updatedAt` doivent correspondre exactement à `request.time`.
6. Tous les identifiants de document (`experimentId`, `uid`) respectent `^[a-zA-Z0-9_\\-]+$` et `size() <= 128`.
7. Les requêtes `list` sur `/experiments` imposent `resource.data.ownerId == request.auth.uid || isAdmin()`.
8. La collection `/admins/{uid}` n'est modifiable que par un administrateur déjà vérifié (bootstrap initial via l'email propriétaire vérifié `barakamichaelklg@gmail.com`) et limite `role` à `'admin'`.

## 2. Les 12 Payloads Hostiles (« Dirty Dozen »)
1. **Unauthenticated Create**: `auth = null` sur `/experiments/exp-1` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: `auth.token.email_verified = false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: `ownerId = "other-user-uid"` différent de `request.auth.uid` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: ajout d'un champ non autorisé `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Document ID Poisoning**: `experimentId` de 300 caractères ou contenant `$` / espaces -> `PERMISSION_DENIED`.
6. **Invalid Enum Module**: `module = "malicious"` hors `['titration', 'purity', 'solutions', 'instrumental', 'galenic', 'pk', 'kinetics', 'formulation', 'biochemistry']` -> `PERMISSION_DENIED`.
7. **Title String Overflow (Denial of Wallet)**: `title` de 500 caractères (`> 140`) -> `PERMISSION_DENIED`.
8. **Fake Client Timestamp**: `createdAt = "2020-01-01T00:00:00Z"` au lieu de `request.time` -> `PERMISSION_DENIED`.
9. **Immutable Owner Tampering on Update**: modification de `ownerId` lors d'un `update` -> `PERMISSION_DENIED`.
10. **Immutable CreatedAt Tampering on Update**: modification de `createdAt` lors d'un `update` -> `PERMISSION_DENIED`.
11. **Cross-Tenant Read (`get`)**: lecture par un non-admin d'un document dont `resource.data.ownerId != request.auth.uid` -> `PERMISSION_DENIED`.
12. **Privilege Escalation on `/admins`**: création ou modification d'un document `/admins/{uid}` par un utilisateur non-admin -> `PERMISSION_DENIED`.
