# ITALIA 2.0 — État de recette et portes de sortie
13 décembre 2026. **Version candidate, non publiée.** Le site stable 1.6.11 sur main reste inchangé pour le code d'application.

## Livré sur la branche
- MU33–35 (partiel) : migration PostgreSQL `supabase/migrations/202612130001_italia_accounts_progress.sql`, profils, memberships et progression. RLS et restrictions d'exécution, identité vérifiée, refus des comptes non actifs, contrôle de révision transactionnel.
- `account/account-core.js` : client d'authentification/synchronisation de contrat, URL Supabase HTTPS et clé publishable seulement, session mémoire, refus de réponse intercompte, conflit sans écrasement. **Ce module n'est pas encore relié au parcours pédagogique.** Pas de refresh token persistant ; reauthentification nécessaire en cas d'expiration. Pas de récupération du mot de passe ni d'interface administrateur dans ce lot.
- Issue #4 : bouton local « Recommencer depuis le début » dans Réglages, création d'un nouveau parcours local (A1-001), conservation du précédent, possibilité de reprendre un ancien parcours. Le pilote et le suivi adaptatif sont isolés par espace de stockage ; réglages vocaux, mode et préférences conservés. Aucun effacement global du site. Les parcours locaux ne constituent pas des comptes privés. Pas de réinitialisation sélective par niveau dans ce lot ; la révision des leçons terminées reste disponible.
- Service worker candidat v2.0.0, empreintes SHA-256 renouvelées pour les ressources modifiées ; ancienne version stable non remplacée.

## Preuves
- Dix tests de contrat client sur transport simulé réussis, y compris dans GitHub Actions.
- Sept tests du redémarrage local avec stockage simulé réussis : création, restauration, isolation, refus d'une fenêtre obsolète, quota et index corrompu.
- [Recette PostgreSQL corrigée](https://github.com/Learning-Italian/Italia/actions/runs/49078450143) : succès sur PostgreSQL 16 isolé avec identités Auth simulées. Première exécution en échec (délimiteur SQL), corrigée. Ce n'est pas une validation Supabase Auth réelle ni une recette de sécurité exhaustive.
- [Recette élargie](https://github.com/Learning-Italian/Italia/actions/runs/49078624977) : syntaxe, empreintes, catalogue, tests de contrats et Chromium tactile ; conclusion non acquise à la rédaction.
- Aucun test physique supplémentaire, aucun compte ni projet Supabase réel créé, aucun service facturé activé.

## Conditions impératives de production
1. Autorisation et connexion du projet Supabase de test (UE, offre gratuite vérifiée ; aucune clé secrète dans le code ou le chat). Appliquer la migration à un environnement isolé et vérifier son schéma Auth réel.
2. Relier le client à l'application : authentification, invitations, récupération, sessions, séparation des caches locaux par UUID, déconnexion, migration explicite des trois espaces historiques, validation stricte/minimisation des données côté serveur. Le contrôle actuel de l'enveloppe JSON est structurel seulement, pas une validation intégrale du schéma pédagogique. Éviter la synchronisation brute de transcriptions personnelles et de préférences propres à l'appareil.
3. Synchronisation CAS de bout en bout, gestion de conflits et des requêtes en vol, essais avec deux comptes et deux appareils, refus intercomptes, suspension, perte de réseau, déconnexion, reprise. Aucun écrasement silencieux.
4. Administration MFA et journalisation ; comptes de test seulement, aucune auto-promotion. Consentement, information, export/effacement, politique de conservation et SMTP. Vérifier les licences des voix avant diffusion commerciale. Examiner les exemples du catalogue personnalisés au premier utilisateur avant diffusion à d'autres.
5. Achever les essais physiques 29.8 (issue #2), aucune notation acoustique non validée. Un report de la phonétique avancée nécessite décision explicite.
6. Valider le redémarrage et la reprise sur les deux appareils physiques, puis les options sélectives de l'issue #4 si elles restent au périmètre.
7. Fusion et publication seulement après recette concluante et plan de retour arrière. Ne pas traiter la version de recette comme version définitive.

Documentation de référence : `docs/italia-2.0-architecture-multi-utilisateur.md`, [ROADMAP.md](https://github.com/Learning-Italian/Italia/blob/main/ROADMAP.md), [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security), [sécurisation API](https://supabase.com/docs/guides/api/securing-your-api).
