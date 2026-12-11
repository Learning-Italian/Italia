# ITALIA — contrôle qualité
Version candidate 1.5.3. La branche main reste la version publique tant que la PR de stabilisation n'est pas fusionnée.

## Vérification automatique
Node.js 22, sans installation de dépendances : `node --test tests/*.test.cjs`.
Les tests couvrent la syntaxe, les ressources PWA, les catalogues, le choix de la voix, les interruptions micro simulées et la sélection des sauvegardes. Ils ne valident pas la qualité phonétique ni le fonctionnement matériel Android.

## Conditions avant publication
- Exporter une progression réelle et conserver le fichier hors navigateur.
- Tester l'ouverture en ligne, puis hors connexion, sans supprimer les données.
- Tester la mise à jour depuis la version précédente, la reprise et la fusion.
- Tester Chrome Android et le navigateur de la tablette : autorisation micro, voix FR/IT, refus micro, pause, reprise et mode avion.
- Vérifier l'absence d'erreurs CSP dans la console, la lecture audio et l'installation PWA.
- Tester uniquement à l'arrêt ; la conduite et l'écran verrouillé ne sont pas validés.
- Ne pas confondre score de transcription et évaluation acoustique.

Les données restent locales, non chiffrées par ITALIA. Aucun compte, secret API ni serveur ajouté. Ne jamais déposer d'exports utilisateurs sur GitHub.
