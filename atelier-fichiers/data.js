const folder = (id, name, parent = null) => ({ id, name, parent, type: 'folder', icon: 'folder' });
const file = (id, name, parent, extension, format, icon) =>
  ({ id, name, parent, extension, format, type: 'file', icon });

const categories = [
  { id: 'folder', name: 'Dossiers', icon: 'folder' },
  { id: 'file', name: 'Fichiers', icon: 'document' }
];

const recognize = {
  id: 'reconnaitre', title: 'Reconnaître les dossiers', icon: 'cursor', mode: 'Guidé',
  kind: 'select', multiple: true, shuffle: true,
  prompt: 'Clique une fois sur chaque dossier, puis vérifie ta sélection.',
  hint: 'Regarde la forme des icônes. Les dossiers ont un petit onglet en haut.',
  success: 'Tu as repéré les dossiers. Ils peuvent contenir des fichiers ou d’autres dossiers.',
  items: [
    folder('classe', 'Ma classe'), file('dessin', 'Mon dessin', null, 'png', 'image', 'image'),
    folder('projets', 'Mes projets'), file('recit', 'Mon histoire', null, 'txt', 'texte', 'document'),
    file('chanson', 'Ma chanson', null, 'mp3', 'audio', 'audio')
  ],
  correct: ['classe', 'projets'],
  feedback: 'Un dessin, une histoire ou une chanson sont des fichiers. Cherche les icônes en forme de dossier.'
};

const sort = {
  id: 'ranger', title: 'Trier les objets', icon: 'sort', mode: 'Guidé',
  kind: 'sort', shuffle: true, targets: categories,
  prompt: 'Maintiens le clic sur un objet, déplace-le vers sa zone, puis relâche.',
  alternative: 'Tu peux aussi sélectionner un objet, puis choisir sa zone.',
  hint: 'Un dossier peut contenir des objets. Un fichier est un objet qu’on peut ranger.',
  success: 'Tout est trié. Tu as distingué les objets à ranger des dossiers qui servent à les organiser.',
  variants: [
    [folder('sport', 'Sport'), file('volcan', 'Le volcan', null, 'pdf', 'document', 'document'),
      file('velo', 'Photo du vélo', null, 'jpg', 'image', 'image'), folder('ecole', 'École')],
    [folder('voyage', 'Voyages'), file('guitare', 'Air de guitare', null, 'mp3', 'audio', 'audio'),
      file('chat', 'Photo du chat', null, 'jpg', 'image', 'image'), folder('jeux', 'Jeux')]
  ]
};

const match = {
  id: 'relier', title: 'Relier l’armoire et l’ordinateur', icon: 'link', mode: 'Autonome',
  kind: 'match', shuffle: true,
  prompt: 'Tire un trait de chaque objet vers son équivalent sur l’ordinateur.',
  alternative: 'Tu peux aussi choisir un objet de chaque côté. Refais un lien pour le corriger.',
  hint: 'Imagine où tu rangerais une feuille, puis où tu rangerais le classeur.',
  success: 'Dans cette comparaison, l’armoire contient le classeur et le classeur contient la feuille.',
  feedback: 'La feuille correspond à ce qu’on range. Cherche ensuite ce qui la contient.',
  items: [
    { id: 'armoire', name: 'Armoire', icon: 'cabinet', target: 'computer' },
    { id: 'classeur', name: 'Classeur', icon: 'binder', target: 'folder' },
    { id: 'feuille', name: 'Feuille', icon: 'document', target: 'file' }
  ],
  targets: [
    { id: 'file', name: 'Fichier', icon: 'document' },
    { id: 'computer', name: 'Ordinateur', icon: 'computer' },
    { id: 'folder', name: 'Dossier', icon: 'folder' }
  ]
};

const tree = {
  id: 'explorer', title: 'Trouver un fichier', icon: 'tree', mode: 'Autonome',
  kind: 'tree',
  prompt: 'Déplie les dossiers et retrouve « Photo du chêne ».',
  hint: 'Ouvre Documents, puis ouvre le dossier sur la nature.',
  success: 'Tu as retrouvé la photo. Le chemin montre les dossiers à traverser pour arriver jusqu’au fichier.',
  feedback: 'Tu as cliqué sur un autre fichier. Explore les dossiers pour chercher la photo.',
  target: 'chene',
  entries: [
    folder('pc', 'Mon ordinateur'), folder('bureau', 'Bureau', 'pc'),
    folder('documents', 'Documents', 'pc'), folder('nature', 'Nature', 'documents'),
    file('chene', 'Photo du chêne', 'nature', 'jpg', 'image', 'image'),
    file('branches', 'Notes sur les arbres', 'nature', 'txt', 'texte', 'document'),
    file('planning', 'Planning de la semaine', 'bureau', 'pdf', 'document', 'document')
  ]
};

const nested = {
  id: 'imbriquer', title: 'Ranger un dossier dans un dossier', icon: 'folder', mode: 'Autonome',
  kind: 'select', shuffle: true,
  prompt: 'Tu as un dossier « École ». Que peux-tu ranger à l’intérieur ? Choisis une réponse.',
  hint: 'Imagine une grande boîte où tu peux ranger une feuille et une boîte plus petite.',
  success: 'Un dossier peut contenir à la fois un fichier, comme un texte, et un sous-dossier, comme « Sciences ».',
  feedback: 'Le dossier « École » peut regrouper des fichiers et des dossiers. Cherche la réponse qui propose les deux.',
  items: [
    { id: 'text-only', name: 'Seulement des fichiers' },
    { id: 'folder-only', name: 'Seulement des dossiers' },
    { id: 'both', name: 'Des fichiers et des dossiers' }
  ],
  correct: ['both']
};

const projects = {
  id: 'projets-classe', title: 'Préparer deux projets de classe', icon: 'sort', mode: 'Autonome',
  kind: 'sort', shuffle: true,
  prompt: 'Ta classe prépare une sortie à la ferme et un spectacle. Range les six fichiers dans le dossier du bon projet.',
  alternative: 'Tu peux faire glisser un fichier, ou le sélectionner puis choisir un dossier.',
  hint: 'Lis le nom de chaque fichier. Une photo peut servir à la sortie ou au spectacle.',
  success: 'Les deux projets sont prêts. Classer par projet permet de garder ensemble des textes, des images et des sons qui servent au même travail.',
  feedback: 'Lis le nom du fichier et pense au projet qui en a besoin. Les deux dossiers peuvent contenir plusieurs sortes de fichiers.',
  targets: [folder('ferme', 'Sortie à la ferme'), folder('spectacle', 'Spectacle')],
  items: [
    { ...file('bergerie', 'Photo de la bergerie', null, 'jpg', 'image', 'image'), target: 'ferme' },
    { ...file('repliques', 'Répliques des acteurs', null, 'txt', 'texte', 'document'), target: 'spectacle' },
    { ...file('tracteur', 'Bruit du tracteur', null, 'mp3', 'audio', 'audio'), target: 'ferme' },
    { ...file('scene', 'Photo de la scène', null, 'jpg', 'image', 'image'), target: 'spectacle' },
    { ...file('fermier', 'Questions pour le fermier', null, 'txt', 'texte', 'document'), target: 'ferme' },
    { ...file('ouverture', 'Musique d’ouverture du spectacle', null, 'mp3', 'audio', 'audio'), target: 'spectacle' }
  ]
};

const paths = {
  id: 'plusieurs-chemins', title: 'Mission du journal de l’école', icon: 'tree', mode: 'Autonome',
  kind: 'tree',
  prompt: 'Prépare le prochain journal de l’école. Retrouve les trois fichiers demandés.',
  hint: 'Les deux « Couverture » ont le même nom. Regarde leur chemin pour distinguer l’ancienne de la nouvelle.',
  success: 'Le journal est prêt à être mis en page. Deux fichiers peuvent avoir le même nom quand ils sont rangés à des emplacements différents.',
  feedback: 'Ce fichier ne correspond pas à la demande en cours. Compare son nom et son chemin avec la consigne.',
  goals: [
    { id: 'couverture-nouvelle', prompt: 'Retrouve « Couverture » dans le numéro en préparation.' },
    { id: 'interview', prompt: 'Retrouve « Interview du bibliothécaire » dans les articles du numéro en préparation.' },
    { id: 'couverture-ancienne', prompt: 'Retrouve maintenant « Couverture » dans le numéro archivé.' }
  ],
  entries: [
    folder('pc', 'Mon ordinateur'), folder('bureau', 'Bureau', 'pc'),
    folder('documents', 'Documents', 'pc'), folder('journal', 'Journal de l’école', 'documents'),
    folder('actuel', 'Numéro en préparation', 'journal'), folder('archives', 'Archives', 'journal'),
    folder('photos', 'Images', 'actuel'), folder('articles', 'Articles', 'actuel'),
    folder('ancien', 'Numéro archivé', 'archives'),
    file('couverture-nouvelle', 'Couverture', 'photos', 'png', 'image', 'image'),
    file('equipe', 'Photo de l’équipe', 'photos', 'jpg', 'image', 'image'),
    file('interview', 'Interview du bibliothécaire', 'articles', 'txt', 'texte', 'document'),
    file('sommaire', 'Sommaire', 'articles', 'txt', 'texte', 'document'),
    file('couverture-ancienne', 'Couverture', 'ancien', 'png', 'image', 'image'),
    file('medias', 'Idées pour le journal', 'bureau', 'txt', 'texte', 'document')
  ]
};

Object.assign(Atelier, {
  activities: [recognize, sort, match, tree, nested, projects, paths],
  lesson: [
    { icon: 'cabinet', label: 'Armoire', equivalent: 'Ordinateur', text: 'Imagine une armoire. Ouvre-la : à l’intérieur, tu peux ranger des classeurs.' },
    { icon: 'binder', label: 'Classeur', equivalent: 'Dossier', text: 'Un classeur regroupe des feuilles. Sur l’ordinateur, un dossier regroupe des fichiers et peut aussi contenir d’autres dossiers.' },
    { icon: 'document', label: 'Feuille', equivalent: 'Fichier', text: 'Une feuille peut porter un dessin. Un fichier peut contenir une image, du texte, de la musique ou une vidéo.' }
  ]
});
