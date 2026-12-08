# L’Atelier des fichiers

Double-cliquez sur [atelier-fichiers.html](../atelier-fichiers.html). Ce fichier se distribue seul et s’ouvre hors ligne dans un navigateur moderne sous Windows ou Linux. Le cours manipule uniquement des objets simulés. Le mode formateur permet de choisir une activité, de mélanger les éléments, de changer de série de tri et de réinitialiser la progression. La mémorisation sur l’appareil est facultative.

Le chapitre 1 propose une démonstration et sept activités. Les premières entraînent la sélection, le glisser-déposer, l’association et le repérage dans une arborescence. Les suivantes abordent les sous-dossiers, le classement de six fichiers par projet et une mission où il faut retrouver trois fichiers dont deux portent le même nom. Les chapitres 2 à 7 et les manipulations complètes de l’explorateur relèvent des phases suivantes.

## Conventions du dépôt

Les autres cours distribuent leur interface et leurs scripts dans un HTML. L’Atelier suit ce format et emploie la police système. Il reprend de la Maison des dossiers les repères visuels du dossier et de la feuille, la sélection avant classement, le chemin visible et les branches à déplier.

[La Maison des dossiers](../maison-des-dossiers.html) et l’Atelier se distribuent chacun avec leur propre HTML. La Maison se prête à une prise en main du simulateur Windows. L’Atelier se prête à un entraînement progressif sur les catégories, le classement par projet et la lecture d’un chemin. Les enseignants peuvent essayer les deux ateliers, puis convenir des activités et des mécanismes qui ont leur place dans un futur parcours commun.

## Générer et tester

Depuis la racine du dépôt, avec Node.js 22 ou supérieur et sans installer de paquet :

```sh
node atelier-fichiers/build.mjs
node --test atelier-fichiers/atelier.test.mjs
```

Le générateur intègre les styles et les scripts dans la page et écrit `atelier-fichiers.html`. Relancez-le après une modification de source et versionnez le fichier généré avec les sources.

Pour lancer la vérification automatisée en Chrome ou Chromium hors ligne, indiquez le chemin de son exécutable à `node atelier-fichiers/browser-check.mjs`.

Pour une vérification en navigateur, ouvrez le HTML en mode hors ligne. Rejouez la démonstration, vérifiez une sélection erronée puis correcte, déposez un objet hors de la zone puis dans chaque catégorie, corrigez un lien tracé et ouvrez Documents → Nature → Photo du chêne. Refaites le tri et les associations au clavier en activant successivement les boutons source et destination. Vérifiez aussi l’affichage étroit, le mode formateur et le rechargement avec et sans sauvegarde locale.

## Ajouter une activité

- Dans `data.js`, ajoutez une entrée dans `activities` avec un identifiant unique, un titre, une icône, un mode, une consigne, un indice et un texte de réussite. Les activités apparaissent automatiquement dans l’accueil, le chapitre et le mode formateur.
- Choisissez le moteur dans le champ `kind`. Pour `select`, renseignez `items`, `correct` et éventuellement `multiple`. Pour `sort`, renseignez `items` ou plusieurs `variants` et des `targets`. Le champ `target` d’un objet donne sa destination et prend par défaut la valeur du champ `type`. Un champ `feedback` peut guider le tri selon le thème de l’exercice. Pour `match`, renseignez `items` avec leurs destinations et la liste `targets`. Pour `tree`, donnez des `entries` et l’identifiant `target` du fichier à trouver ou une liste ordonnée de `goals` avec un identifiant `id` et une consigne `prompt` par fichier. Ajoutez un champ `feedback` pour les activités à vérification explicite et l’arborescence.
- Déclarez `shuffle: true` lorsque l’ordre peut varier. Le mode formateur applique le mélange aux activités compatibles.
- `model.js` expose le modèle de fichiers par identifiant, la recherche d’enfants, le chemin, le déplacement et la remise à zéro. `gestures.js` gère les déplacements au pointeur. `activities.js` assemble les composants d’activité. `app.js` pilote les écrans, la progression et le mode formateur. `page.html` et `style.css` définissent la présentation.
