# Hermes Supervision (APK)

Application Android qui ouvre Hermes360 dans une fenêtre intégrée, garde la session
(connexion une seule fois), et affiche par-dessus les chiffres lus dans la liste des agents.

## Compiler l'APK
1. Ouvrir le dossier `hermes-apk` dans Android Studio.
2. Laisser Android Studio télécharger Gradle et créer le wrapper s'il le propose.
3. Menu Build > Build Bundle(s) / APK(s) > Build APK(s).
4. Le fichier est dans `app/build/outputs/apk/debug/app-debug.apk`.

## Fonctionnement
- `MainActivity.kt` : ouvre Hermes360, conserve les cookies, injecte le script.
- `assets/hermes_overlay.js` : lit la grille des agents (lecture seule) toutes les 30 secondes
  et affiche les compteurs et la liste des agents en bas de l'écran.
- Aucun identifiant n'est stocké dans l'application.

## À faire ensuite
- Ajouter le planning pour calculer les attendus et les absents.
- Ajouter la liste des files d'attente.
