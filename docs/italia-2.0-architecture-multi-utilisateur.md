# ITALIA 2.0 — Architecture multi-utilisateur (phase 32, conception)

Statut : proposition technique, non déployée et non validée sur appareils. Base : ITALIA 1.6.11, branche main préservée. La recette mobile historique reste un prérequis distinct. Aucun service payant activé.

## Objectifs
- Un compte par personne, courriel vérifié et mot de passe, récupération du compte ; démarrage sur invitation, ouverture publique ultérieure après recette.
- Un même compte sur téléphone, tablette et ordinateur ; séparation stricte des comptes sur appareil partagé.
- Conserver les 318 leçons, l'interface et les modes existants. Pas de modification de la reconnaissance vocale dans cette phase.
- Conserver le mode local existant jusqu'à migration explicite. Internet requis pour authentification et synchronisation.
- Administrateur : gérer autorisations/suspensions et statistiques agrégées ; pas d'accès applicatif ordinaire au détail des progressions. MFA administrateur. Les opérateurs de base restent des acteurs privilégiés.
- Aucune conservation distante d'audio brut ni de mots de passe dans le code ou les données pédagogiques.

## Architecture
GitHub Pages héberge les ressources statiques ; Supabase Auth + PostgreSQL hébergent les comptes et les données, dans une région explicitement située dans l'UE (à confirmer dans le tableau de bord). Le navigateur utilise uniquement URL et clé publishable. Jamais de clé secret/service_role dans GitHub ou le navigateur. Les règles RLS sont obligatoires et testées avec des identités réelles distinctes. Les opérations administratives sensibles passent par une fonction serveur authentifiée, autorisée et journalisée ; pas de privilège dérivé de métadonnées modifiables par l'utilisateur.

## Modèle de données
- auth.users : identité gérée par Supabase.
- italia_profiles : UUID de l'utilisateur, nom affiché facultatif, dates ; aucune colonne de rôle modifiable par l'élève.
- italia_memberships : statut pending/active/suspended, rôle learner/admin, écrit uniquement par backend privilégié. Première attribution admin hors navigateur.
- italia_progress : une enveloppe JSON versionnée par compte pour la première intégration, révision serveur monotone, dernière modification serveur. Limite de taille et validation du schéma côté serveur ; conserver uniquement champs pédagogiques nécessaires. À terme normaliser événements et résultats si volumétrie justifiée.
- Synchronisation via RPC transactionnelle avec comparaison de révision (CAS), non par écrasement aveugle ; requête périmée retourne conflit. Une sauvegarde locale par UUID, une file de modifications par UUID ; aucune mutation réseau après changement de compte (epoch + annulation). Lecture du serveur et réconciliation avant reprise. Réessais bornés.
- Fusion : résultats historiques identifiés de façon stable, dédoublonnés ; paramètres selon choix explicite en cas de conflit ; position de reprise selon session validée ou choix de l'utilisateur. Jamais de comparaison reposant uniquement sur l'heure locale.
- Séparation stricte : RLS auth.uid() = user_id ET statut actif ; refus anonyme ; statut suspendu bloque aussi les JWT encore valides. Écriture directe de la progression interdite, RPC contrôlée. Tests d'accès intercomptes y compris RPC.

## Migration de 1.6.11
1. Export chiffré existant recommandé. La clé locale actuelle italia.progress.v1:<pathname> reste intacte.
2. Après connexion au premier compte, proposer explicitement l'association des anciennes données à ce compte (aucune association silencieuse sur appareil partagé).
3. Valider l'enveloppe avec les règles existantes, exclure secrets et préférences propres à l'appareil, présenter résumé ; envoyer une seule fois avec identifiant de migration, révision attendue et confirmation serveur.
4. Si compte déjà alimenté : afficher choix de fusion ou annuler, ne jamais écraser silencieusement.
5. Conserver export et copie locale historique jusqu'à confirmation et vérification sur un autre appareil. Marquer migration seulement après acquittement.
6. Déconnexion : stopper la voix, les sessions et synchronisations ; effacer les caches de données propres au compte en mémoire et les données sensibles locales après traitement de la file non envoyée. Ne pas supprimer le cache statique ou les sauvegardes explicitement exportées. Sur appareil partagé, pas d'accès à la progression précédente.
7. CSP : garder script-src self, livrer SDK fixé et local plutôt que CDN non contrôlé ; ajouter seulement l'origine HTTPS réelle du projet à connect-src. Exclure les requêtes auth/API et données personnelles du service worker ; régénérer empreintes et version lors d'une future publication. Les pages de retour Auth doivent contourner tout cache obsolète.

## Recette obligatoire
Deux comptes A/B + administrateur + anonyme ; deux appareils ; échec réseau, reconnexion, concurrence, reprise après déconnexion, migration répétée, reset mot de passe, suspension avec ancien JWT, tentative d'accès à un autre UUID, tentative d'auto-promotion, export/effacement de compte, rollback statique sans suppression de données. Tests de politiques SQL et test navigateur HTTPS Chrome/Brave sur Xiaomi et tablette. Aucune validation sur seule présence de code.

## Coût et exploitation
Supabase Free : 50 000 utilisateurs actifs mensuels, 500 Mo base, mise en pause après 7 jours de faible activité ; ce ne sont pas des garanties de capacité. Vérifier quotas et taille mesurée. SMTP intégré limité et réservé à des adresses autorisées : SMTP externe requis pour inscriptions/récupérations de vrais utilisateurs, à choisir sans engagement payant. Hébergement UE ne suffit pas à lui seul pour le RGPD : DPA, sous-traitants, information, droits, durée de conservation, sécurité et procédure de suppression à documenter avant ouverture publique. Prévoir sauvegarde/restauration testée et alerte de quotas. Ne pas utiliser de données personnelles réelles en recette.

## Étapes et portes de sortie
32 conception ; 33 auth et comptes ; 34 profil/progression et migration ; 35 synchronisation ; 36 administration ; 37 sécurité et protection des données ; 38 recette multi-utilisateur/appareils ; 39 production. Cette numérotation désigne le lot ITALIA 2.0 et ne remplace pas les recettes historiques 1.6.11. Aucun déploiement sur main tant que les contrôles ne sont pas passés.

## Sources officielles
- https://supabase.com/pricing
- https://supabase.com/docs/guides/auth/passwords
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/platform/regions
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/deployment/going-into-prod
