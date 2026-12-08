const { activities, lesson, renderers, el, icon, button, shuffled } = Atelier;
const main = document.querySelector('#main');
const trainer = document.querySelector('#trainer');
const trainerContent = document.querySelector('#trainer-content');
const key = 'atelier-fichiers-v1';
const initial = { done: [], remember: false };
let progress = initial;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved?.remember && Array.isArray(saved.done)) {
    progress = { remember: true, done: activities.map(item => item.id).filter(id => saved.done.includes(id)) };
  }
} catch {
  // Certains navigateurs refusent le stockage des pages ouvertes par double-clic.
}

let active = 'accueil';
let view;
let variant = 0;
let difficulty = 'guided';

function save() {
  try {
    if (progress.remember) localStorage.setItem(key, JSON.stringify(progress));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function page(id) {
  view?.abort();
  view = new AbortController();
  active = id;
  main.replaceChildren();
}

function focusHeading() {
  const heading = main.querySelector('h1');
  heading.tabIndex = -1;
  heading.focus();
  window.scrollTo(0, 0);
}

function showHome(focus = true) {
  page('accueil');
  const hero = el('section', 'hero');
  const copy = el('div', 'hero-copy');
  copy.append(el('p', 'eyebrow', 'Chapitre 1 · Initiation informatique'),
    el('h1', '', 'Fichiers et dossiers'),
    el('p', 'hero-text', 'Une photo, un texte ou une chanson : comment les reconnaître et les retrouver sur un ordinateur ? Apprends à les ranger dans un espace d’entraînement.'),
    button('Faire la démonstration', 'primary hero-action', () => showLesson()));
  const art = el('div', 'hero-art');
  art.setAttribute('aria-hidden', 'true');
  for (const [kind, name] of [['image', 'photo'], ['document', 'feuille'], ['audio', 'son'], ['folder', 'dossier']]) {
    const decoration = el('div', 'art-' + name);
    decoration.append(icon(kind));
    art.append(decoration);
  }
  hero.append(copy, art);
  const section = el('section', 'home-activities');
  const heading = el('div', 'section-heading');
  heading.append(el('h2', '', 'À toi de jouer'), el('p', 'progress', progress.done.length + ' sur ' + activities.length + ' activités terminées'));
  const cards = el('div', 'cards');
  for (const [index, item] of activities.entries()) {
    const done = progress.done.includes(item.id);
    const card = button('', 'activity-card', () => showActivity(index));
    card.append(icon(item.icon), el('strong', '', item.title),
      el('span', 'card-mode', done ? '✓ Terminée' : item.mode), el('span', 'card-arrow', '→'));
    cards.append(card);
  }
  section.append(heading, cards);
  main.append(hero, section);
  if (focus) focusHeading();
}

function frame(title, current, tag) {
  const layout = el('div', 'lesson-layout');
  const side = el('nav', 'lesson-nav');
  side.setAttribute('aria-label', 'Activités du chapitre');
  side.append(button('← Accueil', 'back', () => showHome()), el('p', 'eyebrow', 'Chapitre 1'),
    el('p', 'nav-title', 'Fichiers et dossiers'));
  const demo = button('Démonstration', 'nav-step', () => showLesson());
  if (current === 'demo') demo.setAttribute('aria-current', 'step');
  side.append(demo);
  for (const [index, item] of activities.entries()) {
    const step = button(item.title + (progress.done.includes(item.id) ? ' ✓' : ''), 'nav-step', () => showActivity(index));
    if (current === item.id) step.setAttribute('aria-current', 'step');
    side.append(step);
  }
  const body = el('section', 'lesson-body');
  body.append(el('p', 'eyebrow', tag), el('h1', '', title));
  layout.append(side, body);
  main.append(layout);
  return body;
}

function showLesson() {
  page('demo');
  const body = frame('Ouvre l’armoire', 'demo', 'Démonstration');
  body.append(el('p', 'lead', 'Un fichier contient quelque chose, comme une photo ou un texte. Un dossier sert à ranger des fichiers et d’autres dossiers.'));
  const stage = el('div', 'demo-stage');
  const actions = el('div', 'demo-actions');
  const explanation = el('div', 'demo-explanation');
  explanation.setAttribute('aria-live', 'polite');
  const next = button('Ouvrir l’armoire', 'primary', () => {
    step++;
    if (step === lesson.length) return showActivity(0);
    update();
  });
  const again = button('Rejouer', 'secondary', () => {
    step = -1;
    update();
    next.focus();
  });
  let step = -1;

  function update() {
    stage.replaceChildren();
    for (const [index, part] of lesson.entries()) {
      if (index > step + 1) break;
      const figure = el('div', 'demo-object');
      figure.append(icon(part.icon), el('strong', '', part.label), el('span', '', part.equivalent));
      stage.append(figure);
    }
    explanation.textContent = lesson[step]?.text ?? 'Ouvre l’armoire pour découvrir ce qu’elle contient.';
    next.textContent = ['Ouvrir l’armoire', 'Ouvrir le classeur', 'Regarder la feuille', 'Premier exercice'][step + 1];
  }

  update();
  actions.append(next, again);
  body.append(stage, explanation, actions);
  focusHeading();
}

function showActivity(index, focus = true) {
  const data = activities[index];
  page(data.id);
  const body = frame(data.title, data.id, data.mode);
  body.append(el('p', 'lead', data.prompt));
  if (data.alternative) body.append(el('p', 'alternative', data.alternative));
  const workspace = el('div', 'activity-stage');
  const output = el('p', 'feedback');
  output.setAttribute('role', 'status');
  const extras = el('div', 'exercise-actions');
  const next = button(index === activities.length - 1 ? 'Revenir à l’accueil' : 'Activité suivante →', 'primary', () => {
    if (index === activities.length - 1) showHome();
    else showActivity(index + 1);
  });
  next.hidden = true;

  function say(message, kind = '') {
    output.className = 'feedback' + (kind ? ' feedback-' + kind : '');
    output.textContent = message;
  }

  function win() {
    if (!progress.done.includes(data.id)) {
      progress = { ...progress, done: [...progress.done, data.id] };
      save();
      const navStep = main.querySelector('[aria-current="step"]');
      navStep.textContent = data.title + ' ✓';
    }
    say('✓ ' + data.success, 'success');
    next.hidden = false;
  }

  extras.append(button('Afficher un indice', 'secondary', () => say(data.hint, 'hint')),
    button('Recommencer', 'secondary', () => showActivity(index)), next);
  body.append(workspace, output, extras);
  renderers[data.kind](workspace, data, {
    say, win, variant, signal: view.signal,
    order: values => data.shuffle && difficulty === 'mixed' ? shuffled(values) : values
  });
  if (focus) focusHeading();
}

function showTrainer() {
  const select = el('select', '');
  for (const [label, value] of [['Démonstration', 'demo'], ...activities.map((item, index) => [item.title, index])]) {
    const option = el('option', '', label);
    option.value = value;
    select.append(option);
  }
  const currentIndex = activities.findIndex(item => item.id === active);
  select.value = currentIndex < 0 ? 'demo' : String(currentIndex);
  const selectLabel = el('label', 'setting', 'Chapitre 1 · choisir une activité');
  selectLabel.append(select);

  const level = el('select');
  for (const [value, label] of [['guided', 'Ordre fixe'], ['mixed', 'Éléments mélangés']]) {
    const option = el('option', '', label);
    option.value = value;
    level.append(option);
  }
  level.value = difficulty;
  level.addEventListener('change', () => { difficulty = level.value; });
  const levelLabel = el('label', 'setting', 'Difficulté de présentation');
  levelLabel.append(level);

  const status = el('p', 'trainer-status');
  status.setAttribute('role', 'status');
  const storage = el('input');
  storage.type = 'checkbox';
  storage.checked = progress.remember;
  storage.addEventListener('change', () => {
    progress = { ...progress, remember: storage.checked };
    if (!save()) {
      progress = { ...progress, remember: false };
      storage.checked = false;
      status.textContent = 'Le navigateur ne permet pas de modifier la sauvegarde sur cet appareil.';
    } else {
      status.textContent = storage.checked ? 'Progression enregistrée sur cet appareil.' : 'Sauvegarde locale désactivée.';
    }
  });
  const storageLabel = el('label', 'check-setting');
  storageLabel.append(storage, ' Mémoriser la progression sur cet appareil');

  const launch = button('Ouvrir', 'primary', () => {
    trainer.close();
    if (select.value === 'demo') showLesson();
    else showActivity(Number(select.value));
  });
  const variantButton = button('Essayer une autre série de tri', 'secondary', () => {
    variant++;
    trainer.close();
    showActivity(activities.findIndex(item => item.variants));
  });
  const reset = button('Réinitialiser la progression', 'secondary', () => {
    if (!window.confirm('Effacer les activités terminées ?')) return;
    progress = { ...progress, done: [] };
    const saved = save();
    if (active === 'accueil') showHome(false);
    else if (currentIndex >= 0) showActivity(currentIndex, false);
    status.textContent = saved ? 'Progression réinitialisée.' : 'Progression de cette session réinitialisée.';
  });
  trainerContent.replaceChildren(selectLabel, levelLabel, storageLabel, status, launch, variantButton, reset);
  trainer.showModal();
}

document.querySelector('#home-button').addEventListener('click', () => showHome());
document.querySelector('#trainer-button').addEventListener('click', showTrainer);
showHome(false);
