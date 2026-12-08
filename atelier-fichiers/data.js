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

Object.assign(Atelier, {
  activities: [recognize, sort, match, tree],
  lesson: [
    { icon: 'cabinet', label: 'Armoire', equivalent: 'Ordinateur', text: 'Imagine une armoire. Ouvre-la : à l’intérieur, tu peux ranger des classeurs.' },
    { icon: 'binder', label: 'Classeur', equivalent: 'Dossier', text: 'Un classeur regroupe des feuilles. Sur l’ordinateur, un dossier regroupe des fichiers et peut aussi contenir d’autres dossiers.' },
    { icon: 'document', label: 'Feuille', equivalent: 'Fichier', text: 'Une feuille peut porter un dessin. Un fichier peut contenir une image, du texte, de la musique ou une vidéo.' }
  ]
});
