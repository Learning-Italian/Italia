# ITALIA — Feuille de route de référence
Actualisation : 13 décembre 2026. Base de production : 1.6.11. Ce document réconcilie les comptes rendus historiques et les preuves GitHub ; il ne certifie pas rétroactivement les tests. Les statuts « historique » sont issus de comptes rendus de conversation, non de nouvelles exécutions. Ne jamais assimiler autorisation de poursuivre, intégration, test logiciel, recette physique et validation pédagogique.

## Parcours historique 1.6.11
| Phase | Objet | État / preuve |
| --- | --- | --- |
| 1–9 | Moteurs et niveaux A1–B1 | Terminées selon bilan historique ; intitulés individuels non retrouvés |
| 10 | Audit et optimisation | Terminé selon bilan historique |
| 11 | B2, 60 leçons | Terminé selon bilan historique |
| 12 | C1 | Validation historique |
| 13 | C2 | Validation historique |
| 14 | Audit ITALIA 1.0 | Verdict explicite non retrouvé |
| 15 | Amélioration conversationnelle | Validation historique |
| 16 | Qualité vocale et corrections | Validation historique, ne certifie pas la phonétique actuelle |
| 17 | Avatar Giulia | Validation historique, animation labiale avancée suspendue |
| 18 | Synchronisation/autonomie | Validation historique ; 1.6.11 reste locale sans compte, Internet requis pour cours interactifs |
| 19 | Audit pédagogique | Validation historique |
| 20 | Publication/installation | Publication effectuée ; tablette non certifiée |
| 21 | Tests réels/corrections définitives | Recette complète non démontrée |
| 22 | Méthode pédagogique adaptative | Validation historique |
| 23 | Leçon pilote Essere et avere, 20 min | Livrée 1.5.4, validation historique ; cycle physique complet en attente |
| 24 | Moteur adaptatif | Livré 1.5.5, validation historique |
| 25 | Corrections et révisions intelligentes | Validation historique avec réserves |
| 26 | Dialogues et conversations adaptatives | Validation historique avec réserves |
| 27 | Évaluation des compétences A1–C2 | Moteurs et interfaces intégrés ; validité pédagogique complète non certifiée |
| 28 | Déploiement sur 318 leçons | Validé avec réserves dans échanges |
| 29 | Optimisation vocale, IA et mode voiture | 29.1 moteur bilingue intégré ; 29.2 avatar amélioré ; 29.3 connecteur IA local expérimental ; 29.4 labo phonétique ; 29.5 prototype lèvres suspendu ; 29.6 prototype IA Android ; 29.7 tests logiciels rapportés, essais matériels requis |
| 29.8 | Recette vocale et phonétique | Partielle ; voir issue #2 |
| 30 | Audit général | Validation technique avec réserves rapportée le 12/12 ; 11/11 nouveaux tests, 69/69 empreintes, 51/51 JS, 14/14 JSON, 318 leçons rapportés ; kit original non retrouvé lors de cette réconciliation. Pas de validation intégrale |
| 31 | Déploiement sécurisé | PR #3 fusionné le 12/12/2026, 11:30:49 UTC ; 44 fichiers modifiés selon PR, import d'archive et conservation des clés prévus. Branches de recette et sauvegarde présentes. Recette réelle distincte |
| 32 (historique) | Téléphone/tablette | Partielle, 2/2 tests locaux rapportés ; tablette non testée physiquement |
| 33 (historique) | Fluidité/ergonomie | Partielle, 3/3 tests locaux rapportés |
| 34 (historique) | Pédagogie/révisions | 8/8 tests locaux rapportés |
| 35 (historique) | Sécurité/authentification | Partielle, 4/4 tests locaux rapportés ; pas de compte en 1.6.11 |
| 36 (historique) | ITALIA 2.0 définitive | Non engagée selon cette feuille de route |

Les intitulés 15–21 ont changé au cours des échanges : dernière formulation retrouvée retenue. Les phases 1–9 sont groupées faute de détail fiable.

## Preuves GitHub vérifiées
- [PR #3](https://github.com/Learning-Italian/Italia/pull/3), commit de fusion [56170bb](https://github.com/Learning-Italian/Italia/commit/56170bb57ce90ca23811ed2b4da72cda27c1409e).
- Branches main, recette/italia-1.6.11, sauvegarde/avant-1.6.11, recette/italia-1.6.8, stabilisation/italia-1.5.3 et develop/italia-2.0-multi-utilisateur retrouvées.
- [Issue #2](https://github.com/Learning-Italian/Italia/issues/2) maintient la recette intégrale 29.8 ouverte ; son ancien libellé de suspension ne reflète pas l'audit technique et le déploiement déjà réalisés. Les réserves demeurent.
- [Protocole figé 29.8](https://github.com/Learning-Italian/Italia/blob/recette/italia-1.6.8/recette/RECETTE_FINALE_29.8.md).
- Code main : modules pilot, adaptive, phase26, phase27/27plus, phase28, phase29/29plus/298 présents. Présence de code ≠ réussite de tous les tests.
- Recette utilisateur du 13/12 : Xiaomi 14 Ultra, migration, interface, voix FR, voix IT, micro, autonomie vocale OK (6/10). Contrastes, incidents, coupure réseau, leçon complète non testés. Tablette 0/10 testés. Aucun échec signalé ; 14/20 contrôles non testés. Le journal pilote partiel ne certifie pas la prononciation.

## Périmètre et réserves
Zéro abonnement / zéro paiement par appel ; Internet requis pour cours interactifs ; pas de notation acoustique sans validation indépendante. Dernier banc trois classes : 491/702 (69,94 %) bonnes distinctions et 93/1404 (6,62 %) contrastes parasites, sous critères 90 % et <5 %. Données apprenants indépendantes et annotateurs requis. Pas de clôture intégrale sur seule recette mobile. Tout report de la phonétique avancée doit être explicitement acté, sans prétendre qu'elle est validée. Animation labiale suspendue. Essais physiques à l'arrêt. Conserver la progression et les réglages.

## ITALIA 2.0 — filière multi-utilisateur séparée
[Architecture](https://github.com/Learning-Italian/Italia/blob/develop/italia-2.0-multi-utilisateur/docs/italia-2.0-architecture-multi-utilisateur.md) : un commit de documentation supplémentaire par rapport à la base de production, aucun code de comptes déployé. Cette filière utilise une autre numérotation : MU32 conception (documentée), MU33 auth/comptes, MU34 profil/progression/migration, MU35 synchronisation, MU36 administration, MU37 sécurité/données, MU38 recette multi-utilisateur, MU39 production. Les préfixes MU sont ajoutés pour éviter la collision avec les phases historiques 32–36. Aucun service Supabase activé ni compte créé selon les éléments disponibles.

## Suite opérationnelle
1. Garder 1.6.11 comme base stable et ne pas reprendre les phases déjà livrées.
2. Ajouter la gestion du redémarrage des apprentissages sur une branche séparée : leçon, niveau, parcours A1–C2 ; sauvegarde, confirmation, conservation des préférences, contrôle des données adaptatives et essais avant fusion. Le pilote dispose déjà de « Recommencer un nouvel essai ».
3. Compléter la recette physique : 4 contrôles Xiaomi, 10 tablette ; diagnostic phonétique non noté, refus micro, changement d'application, Bluetooth si utilisé, réseau, cours de 20 min, reprise et progression.
4. Traiter séparément la réserve phonétique et vérifier droits des voix avant diffusion commerciale.
5. Clôturer les réserves avec preuves, puis reprendre la filière multi-utilisateur sans modifier la base stable avant recette.
6. À chaque phase : consigner version, commit/PR, tests et résultats, réserves, décision explicite et prochain jalon. Ne pas déclarer un test non réalisé comme réussi.

## Avancement concret ITALIA 2.0 — 13 décembre 2026
- [PR #5, candidat de recette](https://github.com/Learning-Italian/Italia/pull/5) ouvert en brouillon, non fusionné : redémarrage intégral local raccordé, conservation de l'ancien parcours, fondations SQL/RLS et client de compte/CAS non relié aux cours. Détails et portes de sortie dans [le dossier de recette](https://github.com/Learning-Italian/Italia/blob/develop/italia-2.0-multi-utilisateur/docs/italia-2.0-recette.md).
- 10/10 tests client et 7/7 tests stockage simulés, 71 empreintes SHA-256 et 318 leçons vérifiées ; PostgreSQL 16 isolé avec Auth simulée réussi. [CI élargie](https://github.com/Learning-Italian/Italia/actions/runs/49078624977) bloquée sur installation de Chromium (Ubuntu 26.04 incompatible avec la version Playwright retenue). [Nouvelle recette Ubuntu 24.04](https://github.com/Learning-Italian/Italia/actions/runs/49078712088) déclenchée ; résultat non acquis au point de suivi.
- Aucun compte Supabase réel créé, aucun service facturé activé. Restent connexion projet, intégration Auth/UI et synchronisation des progressions, administration, droits et sécurité, essais physiques et décision sur la réserve phonétique. Le code public reste 1.6.11. Issue #4 reste ouverte (options sélectives et recette physique à faire).
