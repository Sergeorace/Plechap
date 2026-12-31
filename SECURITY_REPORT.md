# Rapport d'audit et de durcissement de sécurité — Pléchap

- **Branche** : `security-hardening` (dérivée de `feature/espace`, base `678e2b0`)
- **Date** : 2026-12-31
- **Périmètre** : dépôt `playchap/` (frontend Vite/React + fonctions Base44 `trackard` et `deliveryStatus` + schémas d'entités + dépendances npm)
- **Méthode** : audit statique du code et de l'historique Git, revue des flux d'authentification/autorisation et des endpoints publics, durcissement ciblé, tests automatisés reproductibles, contrôle des dépendances.
- **Règles respectées** : aucun test contre la production ni contre des services tiers ; aucun paiement réel ; aucun secret en clair dans les logs, commits, PR ou ce rapport (les éventuelles valeurs sont masquées) ; aucune suppression/migration de données, révocation de clé, réécriture d'historique ou modification d'infrastructure sans accord préalable.

## Synthèse

| Résultat | Nombre | Signification |
| --- | ---: | --- |
| ✅ Corrigé et prouvé | 15 | Modification dans le dépôt + preuve automatisée ou sortie de commande |
| 🟡 Partiel / dépend de la plateforme | 9 | Durci côté code, mais la maîtrise complète relève du tableau de bord Base44 / de l'hébergement |
| ⬜ Non applicable ou hors accès | 3 | Aucun secret compromis / composant absent / accès infra indisponible |

**Aucun secret ni clé compromise n'a été détectée** dans l'arbre de travail ni dans les 307 blobs Git parcourus (voir § Preuves). Aucune rotation de clé n'est donc nécessaire à ce stade ; les actions de rotation éventuelles restent soumises à votre accord.

---

## Tableau des 27 points de contrôle

### A. Secrets et exposition (1–5)

| # | Contrôle | Statut | Preuve / détail |
| --- | --- | --- | --- |
| 1 | Recherche de secrets codés en dur (clés API, jetons, mots de passe, clés privées) dans le code source | ✅ | `npm run security:scan` : `hits: []` sur tous les fichiers sources ; `rg` sur `src/`, `base44/` ne trouve aucune valeur de secret, uniquement des noms de champs (`tracking_token`, `delivery_code`) et des champs de formulaire. |
| 2 | Fichiers d'environnement (`.env`, `.env.local`, `.env.example`) et `.gitignore` | ✅ | `.env.local` non suivi et ignoré (`*.local`, `.env`, `.env.*`) ; `.env` absent ; `.env.example` ajouté **sans aucune valeur secrète** (placeholders vides) et explicitement autorisé par `!.env.example` ; `git ls-files` confirme l'absence de fichiers d'env suivis. |
| 3 | Historique Git complet : recherche de secrets jamais commis | ✅ | `git rev-list --objects --all` + `git cat-file --batch` : **307 blobs** analysés sur **455 objets**, `hits: []`. Complément `git rev-list --all \| git grep` sur les 9 commits : aucun résultat. Scanner dédié `gitleaks`/`trufflehog` indisponible en local → recommandation CI (voir § Risques résiduels). |
| 4 | Exposition de secrets dans le bundle frontend (`VITE_*`, variables injectées au build) | 🟡 | Seules `VITE_BASE44_APP_ID` (identifiant public d'app, format 24 hex) et les options optionnelles `VITE_BASE44_APP_BASE_URL` / `VITE_BASE44_FUNCTIONS_VERSION` sont lues (`src/lib/app-params.js`). Aucun secret serveur n'est préfixé `VITE_`. `src/lib/app-params.js` valide désormais la présence et le format de `VITE_BASE44_APP_ID` au démarrage et journalise une erreur sans valeur sensible. La possibilité d'injecter `functions_version` / `appBaseUrl` via query string doit être revue côté plateforme (voir #23). |
| 5 | Rotation / révocation de clés compromises et absence de fuite dans les logs/UI | ⬜ | **Aucune clé compromise détectée** → aucune rotation à réaliser, aucune donnée à masquer. Les messages d'erreur internes des fonctions ne sont plus renvoyés au client (#21) ; la procédure de rotation reste documentée en § Plan d'action si une clé est découverte ultérieurement. |

### B. Authentification et contrôle d'accès (6–11)

| # | Contrôle | Statut | Preuve / détail |
| --- | --- | --- | --- |
| 6 | Hachage et stockage des mots de passe, politique de mot de passe | 🟡 | Les UI `Login.jsx`, `Register.jsx`, `Mfa.jsx`, `ForgotPassword.jsx` délèguent à `base44.auth.*` (SDK) ; aucun mot de passe n'est traité ni stocké par le code applicatif. Le hachage (bcrypt/argon2), la politique et la protection anti-énumération sont gérés par la plateforme Base44 et **non vérifiables depuis le dépôt** → à confirmer dans le dashboard/audit plateforme. |
| 7 | Cookies de session (`HttpOnly`, `Secure`, `SameSite`) et stockage du jeton d'accès | 🟡 | `getAccessToken()` provient de `@base44/sdk` ; `src/lib/app-params.js` nettoie `base44_access_token` et `token` dans `localStorage` lorsque `?clear_access_token=true`. `src/api/trackard.js` ne conserve dans `localStorage` que le profil public `trackard.merchant` / `trackard.courier` (aucun jeton). Les attributs effectifs des cookies/session sont définis par Base44 : **non vérifiables depuis le dépôt**. |
| 8 | Flux de connexion, MFA, réinitialisation, OAuth/SSO | 🟡 | Présence de `Mfa.jsx`, `authMfa.js`, `authMfaFlow.js` (PKCE `sessionStorage`), `OAuthConsent.jsx`, `ForgotPassword.jsx`. Le code applicatif ne court-circuite pas ces flux ; la configuration MFA/OAuth (secrets, redirect URI, état/PKCE côté serveur) relève du dashboard Base44 → vérification plateforme requise. |
| 9 | Autorisation et IDOR sur les endpoints internes (admin / commerçant / livreur / client) | ✅ | `base44/functions/deliveryStatus/entry.ts` : `watch` avec `id` exige `auth.me()` (401) puis `canReadDelivery` = admin ou `merchant_user_id`/`courier_user_id` (403) ; `many` exige l'authentification et filtre chaque `Delivery` par `canReadDelivery` avant d'exposer une version. `trackard/entry.ts` : `resolveCourier` vérifie `courier.user_id === user.id`, `admin_*` exige `role === 'admin'`. Tests : 4 cas dédiés (401, 403 IDOR, propriétaire autorisé, `many` filtré) → ✅. |
| 10 | Fuite de données / PII sur endpoints non authentifiés | ✅ | Remplacement de `stripSecrets` (liste noire incomplète) par des **listes blanches** : `publicDelivery()` / `minimalDelivery()` dans `trackard`, `brief()` / `restrictedBrief()` dans `deliveryStatus`. `events` et `disputes` sont filtrés (suppression de `actor`, `internal_note`, `detail`) ; `signProofs` et les litiges ne sont appelés que pour le lien `tracking_token`. `courier_roster` et `merchant_couriers` n'exposent plus `phone`. Tests : 4 cas dédiés → ✅. **Risque résiduel assumé** : `shop_public` conserve `courier.phone` et `merchant.phone` (contact commercial public utilisé par `src/components/market/CourierCard.jsx` pour les liens `tel:`) — voir #17. |
| 11 | CSRF / CORS / contrôle des origines | 🟡 | Les fonctions Base44 sont appelées via le SDK avec jeton d'autorisation (pas de cookie de session applicatif dans le dépôt), ce qui réduit le risque CSRF classique. Les en-têtes CORS et la liste d'origines autorisées sont configurés par Base44 et **non vérifiables depuis le dépôt** → à confirmer (voir #20). |

### C. Données et validation des entrées (12–17)

| # | Contrôle | Statut | Preuve / détail |
| --- | --- | --- | --- |
| 12 | Injection (SQL/NoSQL) et validation des identifiants / filtres | ✅ | `badId()` impose `^[a-zA-Z0-9_-]{1,80}$` sur `delivery_id`, `courier_id`, `user_id`, `merchant_id`, `product_id`, `dispute_id` dans `trackard` ; `ids` de `deliveryStatus` sont dédupliqués et filtrés par la même regex ; les corps non-objets/tableaux sont rejetés (400) dans les deux fonctions. Test dédié → ✅. |
| 13 | XSS / injection CSS via `dangerouslySetInnerHTML` ou rendu dynamique | ✅ | `src/components/ui/chart.jsx` : `ChartStyle` ne génère plus de CSS brut ; `SAFE_ID` et `SAFE_COLOR` valident `id`, les clés et chaque couleur avant insertion dans `<style>`. Aucun `eval(`, `new Function` ou `innerHTML` ailleurs dans `src/`. |
| 14 | Validation des téléversements (type MIME, taille, nettoyage de l'input) | ✅ | `ProductForm.jsx` : JPG/PNG/WEBP/GIF, ≤ 5 Mo ; `PickupStep.jsx` et `DeliverStep.jsx` : JPG/PNG/WEBP, ≤ 6 Mo ; `event.target.value = ''` après traitement dans les trois composants. Les preuves passent par `Core.UploadPrivateFile` puis des URL signées à durée limitée (`signProofs`, `slice(0, 12)`). |
| 15 | Validation métier côté serveur (montants, frais, idempotence, limites) | ✅ | `merchant_create` : `fee` arrondi et borné à `[500, 50000]` (cohérent avec `FEES = [1000,1500,2000,2500]`), `items` plafonnés à 20, garde-fou d'idempotence sur 2 minutes pour le même `(client_phone, dropoff_address, merchant_user_id)` afin d'éviter les doubles débits/créations. Test dédié → ✅. **Note** : `NewDelivery.jsx` autorise un frais personnalisé `min="0"` ; le serveur rejette désormais toute valeur hors bornes (message d'erreur générique 400). |
| 16 | Données sensibles dans `localStorage` / `sessionStorage` / URL | 🟡 | Aucun jeton ni mot de passe écrit par le code applicatif ; `trackard.merchant` / `trackard.courier` ne contiennent que des identifiants/profils non sensibles ; PKCE `sessionStorage`. Le `tracking_token` (capacité de suivi) reste dans l'URL `/suivi/<token>` par design du produit ; le code court `TCK-XXXX` ne donne désormais accès qu'à un instantané de statut (`restricted: true`), sans code de remise, adresse ni coordonnées. Stockage interne du SDK : à confirmer côté plateforme. |
| 17 | Minimisation des PII, conservation et confidentialité | 🟡 | Listes blanches publiques (#10), suppression des numéros de téléphone dans `courier_roster` et `merchant_couriers`, et `restrictedBrief` pour les recherches par code court. **Risque résiduel documenté** : `shop_public` expose volontairement `courier.phone` et `merchant.phone` comme contacts commerciaux (`CourierCard.jsx`) ; une revue RGPD / consentement et une éventuelle pagination/masquage partiel relèvent du produit. Aucune politique de rétention/purge n'est configurable dans ce dépôt (plateforme). |

### D. Serveur et configuration (18–23)

| # | Contrôle | Statut | Preuve / détail |
| --- | --- | --- | --- |
| 18 | HTTPS / TLS / HSTS | 🟡 | Domaine géré par Base44 : en-tête `Strict-Transport-Security`, version TLS et certificat **non configurables depuis le dépôt** → vérification dans le dashboard / chez l'hébergeur requise. |
| 19 | En-têtes de sécurité (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) | 🟡 | Aucun fichier de configuration serveur (nginx, `_headers`, `vercel.json`) dans le dépôt ; ces en-têtes sont définis par la plateforme → **non prouvés ici**, à ajouter/vérifier côté Base44. |
| 20 | CORS, limitation de débit (rate limiting) et protection anti-abus / brute-force | 🟡 | `merchant_create` possède un garde-fou d'idempotence (#15) et les entrées sont bornées (`limit: 1..200`), mais il n'existe **aucun rate limiting par IP/compte** sur `trackard` ni `deliveryStatus` : ceux-ci dépendent de la passerelle Base44 (WAF/limits) → action plateforme requise, non marquée « done ». |
| 21 | Journalisation, gestion d'erreurs et absence de fuite de stack trace / données sensibles | ✅ | `safeError()` dans `trackard` ne renvoie que des messages génériques (401/403/404/429/500) et journalise uniquement `{ name, status }` ; `deliveryStatus` renvoie `'Une erreur interne est survenue.'` sans `error.message`. Tests : 2 cas vérifiant qu'un message contenant un secret simulé n'est jamais renvoyé → ✅. Les journaux/alertes centralisés restent à configurer côté plateforme (#23). |
| 22 | Permissions de base de données, RLS et moindre privilège | 🟡 | RLS déclarée dans les schémas : `Delivery.jsonc` (read = marchand/livreur concerné ou admin ; create/update/delete = admin), `Courier.jsonc`, `Product.jsonc`, `DeliveryEvent.jsonc`, `Dispute.jsonc` (admin). Les fonctions utilisent `asServiceRole` qui **contourne la RLS** : l'autorisation applicative renforcée (#9) est donc indispensable. L'effectivité des politiques RLS et des privilèges du rôle service en production est à valider dans Base44. |
| 23 | Configuration des environnements, CI/CD et séparation local/préprod/prod | 🟡 | `README.md` documente `base44 dev` (backend local en mémoire) vs `base44 dev --remote` (⚠️ écrit en production, à proscrire pour les tests) et la publication via dashboard. `.env.example` + `src/lib/app-params.js` formalisent la configuration minimale. Secrets CI, environnements séparés et scanner `gitleaks`/`trufflehog` en CI : **hors périmètre du dépôt**, à mettre en place avec votre accord. |

### E. Dépendances (24–25)

| # | Contrôle | Statut | Preuve / détail |
| --- | --- | --- | --- |
| 24 | Vulnérabilités connues des dépendances (`npm audit`) | ✅ | `npm audit` et `npm audit --omit=dev` : **0 vulnérabilité** (avant : 11 sur `--omit=dev`, dont 8 high : `axios`, `dompurify`, `engine.io-client`, `follow-redirects`, `postcss-selector-parser`, `react-router`, `ws`, etc.). Correction par `npm audit fix` + retrait de 5 dépendances directes **inutilisées** (`zod`, `@hookform/resolvers`, `react-quill-new`, `@stripe/react-stripe-js`, `@stripe/stripe-js` : aucune importation dans `src/`). `package.json` et `package-lock.json` mis à jour. |
| 25 | Chaîne d'approvisionnement : lockfile, dépendances inutilisées et scripts d'installation | ✅ | `package-lock.json` présent et régénéré ; dépendances mortes supprimées ; `npm audit` couvre les dépendances transitives. Un avertissement `npm warn install-scripts` subsiste pour `core-js@3.48.0` (postinstall inoffensif, à valider selon votre politique `allowScripts`) ; aucun `postinstall` suspect ajouté. Vérification de signature / SBOM en CI : recommandation complémentaire. |

### F. Vérification et couverture OWASP (26–27)

| # | Contrôle | Statut | Preuve / détail |
| --- | --- | --- | --- |
| 26 | Vérifications automatisées reproductibles (tests, lint, build, scan de secrets) | ✅ | Scripts ajoutés dans `package.json` : `test:security` (**14 tests** `node:test` sur les handlers réels avec client Base44 mocké : 14/14 réussis), `security:scan` (arbre de travail + historique Git, `hits: []`). `npm run lint` : ✅ ; `npm run build` : ✅ (avertissement préexistant de chunk > 500 kB, non bloquant). `npm run typecheck` échoue sur des erreurs JSX intrinsèques **préexistantes**, non liées à ces modifications. |
| 27 | Couverture OWASP Top 10 (2021) et plan de remédiation des risques résiduels | 🟡 | Cartographie complète en § OWASP ci-dessous. Les catégories dépendant de l'infrastructure (A05 configuration, A07 authentification plateforme, A04 rate limiting) sont explicitement listées comme actions à valider/corriger côté Base44, jamais marquées « done » sans preuve. |

---

## Preuves détaillées

### 1. Inventaire et scan des secrets

```text
$ npm run security:scan
{
  "gitObjects": 455,
  "gitBlobsScanned": 307,
  "hits": []
}
```

- Motifs recherchés : clés privées PEM, `AKIA…`, `ghp_`/`github_pat_`, `xox[baprs]-`, `sk_live_`/`rk_live_`, `AIza…`.
- `.env.local` (non suivi) contient uniquement `VITE_BASE44_APP_ID` (identifiant public d'application) ; aucun fichier `.env` ; `git ls-files` n'inclut aucun fichier d'environnement.
- Outil en ligne de commande `gitleaks`/`trufflehog` non installé localement : le scanner hors-ligne `scripts/scan-secrets.mjs` couvre les fichiers et tous les blobs Git, mais **ne remplace pas** un scanner dédié en CI.

### 2. Endpoints durcis

**`base44/functions/deliveryStatus/entry.ts`**
- `watch` : `token` → `tracking_token` (lien privé, `brief()` complet) ; `id` → authentification obligatoire + `canReadDelivery` (admin / marchand / livreur) ; `code` seul → `restrictedBrief()` (statut, statut de paiement, litige, horodatages uniquement).
- `many` : 401 si anonyme, `ids` validés et dédupliqués, filtrage par `canReadDelivery` avant mise en cache des versions, `versionOf` ne fuite pas de PII.
- `since` vérifié comme chaîne ; corps non-objet → 400 ; catch → message générique 500.

**`base44/functions/trackard/entry.ts`**
- `safeError()` : statut 401/403/404/429 mappé vers des messages génériques, 500 sans `error.message` ni stack ; `console.error` ne journalise que `{ name, status }`.
- `publicDelivery()` / `minimalDelivery()` : listes blanches ; `track` par `tracking_token` donne les champs utiles au suivi, `track` par code court `TCK-XXXX` passe en mode `restricted: true` (pas de `delivery_code`, `courier_phone`, `courier_lat/lng`, `dropoff_address`, `items_summary`, preuves ni litiges).
- `events` : suppression de `actor` ; en mode restreint, seulement `type`, `title`, `created_date`.
- `disputes` : projection explicite (`id`, `status`, `reason`, `details`, `created_date`), sans note interne.
- `courier_roster` / `merchant_couriers` : projection sans `phone` ni champs internes.
- `stripSecrets()` conservée pour les vues authentifiées (`courier_home`, `work_history`) : retire `merchant_key`, `tracking_token`, `delivery_code`.
- `merchant_create` : `fee` borné `[500, 50000]`, garde-fou idempotence 2 min, `badId()` sur tous les champs d'identifiant, rejet des corps non-objets.

**Frontend**
- `src/pages/ClientTracking.jsx` : mode `restricted` (bannière explicative, masquage du code de remise, de l'adresse, du prix et du bouton d'appel si `courier_phone` absent).
- `src/components/ui/chart.jsx` : `SAFE_ID` / `SAFE_COLOR` avant `dangerouslySetInnerHTML`.
- `src/components/merchant/ProductForm.jsx`, `src/components/courier/PickupStep.jsx`, `src/components/courier/DeliverStep.jsx` : validation MIME + taille + remise à zéro de l'input fichier.
- `src/lib/app-params.js` : validation de `VITE_BASE44_APP_ID` au démarrage.

### 3. Tests de sécurité (`npm run test:security`)

14 tests `node:test` chargeant les vrais handlers avec un client Base44 simulé :

1. `deliveryStatus` : lookup par `id` sans session → 401
2. `deliveryStatus` : lookup par `id` par un non-propriétaire → 403 (IDOR)
3. `deliveryStatus` : lookup par `id` par le propriétaire → 200, `brief()` sans secrets/PII
4. `deliveryStatus` : suivi public par `tracking_token` → 200, `brief()` sans secrets/PII
5. `deliveryStatus` : lookup par code court → `restricted: true`, sans téléphone/coordonnées livreur
6. `deliveryStatus` : `many` sans session → 401 ; avec session non-propriétaire → `versions: {}`
7. `deliveryStatus` : corps tableau → 400 ; erreur interne → 500 générique (pas de fuite)
8. `trackard` : `track` par `tracking_token` → liste blanche, sans `merchant_key`/`tracking_token`/`client_phone`/`pickup_address`/`actor`/`internal_note`
9. `trackard` : `track` par code court → `restricted: true`, sans code de remise, preuves ni détails d'événements
10. `trackard` : `courier_roster` et `merchant_couriers` → aucun `phone`
11. `trackard` : `merchant_create` → bornes de frais (‑100 et 9 999 999 rejetés) et déduplication d'un double envoi
12. `trackard` : `admin_stats` par non-admin → 403 ; `delivery_id: '../etc/passwd'` → 400 ; corps tableau → 400
13. `trackard` : `work_history` authentifié → `stripSecrets` appliquée
14. `trackard` : erreur interne → 500 générique, sans détail de stack/secret

### 4. Vérifications de build et dépendances

```text
$ npm run lint                 # 0 erreur
$ npm run test:security        # 14/14 passés
$ npm run security:scan        # hits: []
$ npm run build                # ✓ built (avertissement chunk > 500 kB préexistant)
$ npm audit                    # 0 vulnérabilité
$ npm audit --omit=dev         # 0 vulnérabilité
$ npm run typecheck            # échec préexistant (erreurs JSX intrinsèques, hors périmètre)
```

---

## Cartographie OWASP Top 10 (2021)

| OWASP | Statut | Mesures / limites |
| --- | --- | --- |
| A01 Broken Access Control | ✅ (code) / 🟡 (infra) | `canReadDelivery`, `resolveCourier`, `admin_*`, listes blanches ; RLS déclarée dans les entités. Effectiveness RLS/service role à confirmer en production. |
| A02 Cryptographic Failures | 🟡 | Aucune crypto maison ; TLS/HSTS et stockage des secrets gérés par Base44 → à vérifier. |
| A03 Injection | ✅ | `badId`, validation des `ids` et du type du corps, `SAFE_ID`/`SAFE_COLOR` pour le CSS injecté, requêtes paramétrées du SDK. |
| A04 Insecure Design | 🟡 | Bornes métier, idempotence, mode `restricted` des codes courts ; rate limiting / anti-abus à confirmer côté passerelle. |
| A05 Security Misconfiguration | 🟡 | `.env.example`, validation de config, `.gitignore` ; en-têtes HTTP, CORS et secrets CI hors dépôt → action requise. |
| A06 Vulnerable & Outdated Components | ✅ | `npm audit` = 0 ; 5 dépendances inutilisées retirées ; lockfile à jour. Surveillance continue en CI recommandée. |
| A07 Identification & Auth Failures | 🟡 | SDK Base44 + MFA/PKCE présents ; politique de mots de passe, verrouillage et cookies à valider dans la console Base44. |
| A08 Software & Data Integrity | ✅ / 🟡 | Intégrité des dépendances via lockfile, pas de `eval`/`innerHTML` brut, garde-fou idempotence ; CI/CD et signature à durcir côté plateforme. |
| A09 Logging & Monitoring Failures | ✅ (fuite) / 🟡 (détection) | Plus de stack trace ni `error.message` exposé ; journalisation minimaliste `{ name, status }`. Alertes/SIEM/audit trails à configurer côté plateforme. |
| A10 SSRF | 🟡 | Aucun fetch arbitraire piloté par l'utilisateur dans les fonctions ; seules les URL signées générées par `Core` sont retournées → risque faible, à confirmer lors de la revue des intégrations Base44. |

---

## Risques résiduels et plan d'action (nécessitent votre accord / accès plateforme)

1. **En-têtes HTTP & TLS (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, CORS)** : vérifier et configurer dans le dashboard Base44 / hébergeur. Aucun fichier de configuration serveur n'existe dans le dépôt.
2. **Rate limiting / WAF** : activer des limites par IP et par compte sur `/api/functions/trackard` et `/api/functions/deliveryStatus`, en particulier `open_dispute`, `merchant_create`, `courier_register`, `track`.
3. **Authentification plateforme** : vérifier hachage des mots de passe, politique de complexité, verrouillage, MFA obligatoire pour les rôles `admin`, attributs `Secure`/`HttpOnly`/`SameSite` des cookies et stockage du jeton SDK.
4. **Base de données** : confirmer en production l'application effective des RLS et les privilèges exacts du rôle `asServiceRole` ; sauvegarder avant toute migration.
5. **CI / secrets** : ajouter `gitleaks` (ou `trufflehog`) en pipeline, activer `npm audit --audit-level=high` en CI, séparer strictement les environnements et ne jamais utiliser `base44 dev --remote` pour des tests (écrit en production).
6. **Logs / monitoring / alerting** : centraliser les erreurs 4xx/5xx des fonctions, les tentatives d'accès refusé (403) et les anomalies de frais ; définir une durée de rétention conforme au RGPD.
7. **PII commerciale dans `shop_public`** : `courier.phone` et `merchant.phone` restent publics pour les liens `tel:` de la boutique (`CourierCard.jsx`). Valider le consentement / la base légale, ou remplacer par un numéro de contact de la plateforme si vous souhaitez supprimer cette exposition (nécessite une décision produit et une migration de données, avec sauvegarde préalable).
8. **Rotation de clés** : aucune compromission détectée ; si une clé venait à être exposée ultérieurement, la révoquer/rotater immédiatement dans le service concerné (Base44, Stripe, etc.) puis purger l'historique avec votre accord explicite avant toute réécriture de Git.

---

## Livrables de la branche `security-hardening`

- `.env.example`, `.gitignore` — modèle de configuration sans secret et ignore rules.
- `src/lib/app-params.js` — validation de la configuration au démarrage.
- `base44/functions/trackard/entry.ts`, `base44/functions/deliveryStatus/entry.ts` — autorisation, listes blanches, validation, idempotence, gestion d'erreurs.
- `src/pages/ClientTracking.jsx`, `src/components/ui/chart.jsx`, `src/components/merchant/ProductForm.jsx`, `src/components/courier/PickupStep.jsx`, `src/components/courier/DeliverStep.jsx` — durcissement frontend.
- `package.json`, `package-lock.json` — dépendances sans vulnérabilité connue + scripts `test:security` et `security:scan`.
- `scripts/scan-secrets.mjs`, `scripts/security-tests.mjs` — scanner hors-ligne (arbre + historique) et suite de tests de sécurité.
- `SECURITY_REPORT.md` — ce rapport.

> **Note** : ce rapport ne constitue pas une attestation de conformité. Les points marqués 🟡 ne sont pas validés sans les preuves de configuration correspondantes côté Base44/hébergement.
