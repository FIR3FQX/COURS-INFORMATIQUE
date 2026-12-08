const { VirtualFiles, shuffled, bindGesture } = Atelier;

function el(tag, className = '', content = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}

function icon(name) {
  const node = el('span', 'icon icon-' + name);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function button(label, className, action) {
  const node = el('button', className, label);
  node.type = 'button';
  if (action) node.addEventListener('click', action);
  return node;
}

function tile(item, className, action) {
  const node = button('', className, action);
  if (item.icon) node.append(icon(item.icon));
  node.append(el('span', '', item.name));
  return node;
}

function mark(node, selected) {
  node.setAttribute('aria-pressed', String(selected));
}

function selection(area, data, context) {
  const selected = new Set();
  const tiles = el('div', 'tiles');
  for (const item of context.order(data.items)) {
    const node = tile(item, 'tile', () => {
      const wasSelected = selected.has(item.id);
      if (!data.multiple) {
        selected.clear();
        for (const sibling of tiles.children) mark(sibling, false);
      }
      if (wasSelected) selected.delete(item.id);
      else selected.add(item.id);
      mark(node, selected.has(item.id));
    });
    mark(node, false);
    tiles.append(node);
  }
  area.append(tiles, button('Vérifier', 'primary verify', () => {
    if (!selected.size) return context.say('Sélectionne au moins un objet avant de vérifier.');
    if (selected.size === data.correct.length && data.correct.every(id => selected.has(id))) context.win();
    else context.say(data.feedback, 'hint');
  }));
}

function sorting(area, data, context) {
  const items = context.order(data.variants?.[context.variant % data.variants.length] ?? data.items);
  const itemsById = new Map(items.map(item => [item.id, item]));
  const placed = new Set();
  const sources = el('div', 'tiles');
  const targets = el('div', 'target-grid');
  const workspace = el('div', 'workspace');
  let chosen = null;
  let ghost = null;
  let activeTarget = null;

  function choose(node) {
    if (chosen) mark(chosen, false);
    chosen = node;
    if (node) mark(node, true);
  }

  function place(origin, destination) {
    const item = itemsById.get(origin.dataset.item);
    if (!destination) {
      context.say('L’objet est resté à sa place. Relâche-le sur l’une des zones de tri.');
      return;
    }
    const zone = destination.dataset.target;
    if ((item.target ?? item.type) !== zone) {
      const guidance = item.type === 'folder'
        ? 'Cet objet peut contenir des fichiers. Essaie la zone Dossiers.'
        : 'Cet objet contient du texte, une image ou un son. Essaie la zone Fichiers.';
      context.say(data.feedback ?? guidance, 'hint');
      return;
    }
    destination.nextElementSibling.append(el('li', '', item.name));
    placed.add(item.id);
    choose(null);
    origin.disabled = true;
    origin.classList.add('placed');
    origin.querySelector('span:last-child').append(' ✓');
    const next = sources.querySelector('button:not(:disabled)');
    if (next) {
      next.focus();
      const remaining = items.length - placed.size;
      context.say(item.name + ' est rangé. Il reste ' + remaining + (remaining === 1 ? ' objet.' : ' objets.'), 'success');
    } else {
      destination.focus();
      context.win();
    }
  }

  for (const item of items) {
    const origin = tile(item, 'tile gesture-source', () => choose(chosen === origin ? null : origin));
    origin.dataset.item = item.id;
    mark(origin, false);
    sources.append(origin);
  }
  for (const target of data.targets) {
    const destination = tile(target, 'drop-target', () => {
      if (chosen) place(chosen, destination);
      else context.say('Choisis d’abord un objet à ranger.');
    });
    destination.dataset.target = target.id;
    const container = el('div', 'target-box');
    container.append(destination, el('ul', 'placed-list'));
    targets.append(container);
  }
  workspace.append(sources, targets);
  area.append(workspace);

  bindGesture(workspace, {
    source: '[data-item]', target: '[data-target]',
    start(origin) {
      choose(origin);
      ghost = el('div', 'drag-ghost', itemsById.get(origin.dataset.item).name);
      ghost.prepend(icon(itemsById.get(origin.dataset.item).icon));
      workspace.append(ghost);
      workspace.classList.add('dragging');
    },
    move(point, destination) {
      ghost.style.left = point.clientX + 'px';
      ghost.style.top = point.clientY + 'px';
      activeTarget?.classList.remove('target-hover');
      activeTarget = destination;
      activeTarget?.classList.add('target-hover');
    },
    finish(origin, destination) {
      ghost.remove();
      activeTarget?.classList.remove('target-hover');
      activeTarget = null;
      workspace.classList.remove('dragging');
      place(origin, destination);
      choose(null);
    }
  });
}

function matching(area, data, context) {
  const links = new Map();
  const sourceNodes = new Map();
  const targetNodes = new Map();
  const workspace = el('div', 'match-workspace');
  const canvas = el('canvas', 'links');
  canvas.setAttribute('aria-hidden', 'true');
  const left = el('div', 'match-column');
  const right = el('div', 'match-column');
  let chosen = null;
  let cursor = null;

  function draw() {
    const bounds = workspace.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
    const pen = canvas.getContext('2d');
    pen.scale(scale, scale);
    pen.lineWidth = 3;
    pen.lineCap = 'round';
    const center = (node, edge) => {
      const rect = node.getBoundingClientRect();
      return [rect[edge] - bounds.left, rect.top + rect.height / 2 - bounds.top];
    };
    function line(from, to, end) {
      const [x, y] = center(from, 'right');
      const [endX, endY] = end ?? center(to, 'left');
      const gap = (endX - x) / 2;
      pen.strokeStyle = end ? '#a15032' : '#216758';
      pen.beginPath();
      pen.moveTo(x, y);
      pen.bezierCurveTo(x + gap, y, endX - gap, endY, endX, endY);
      pen.stroke();
    }
    for (const [from, to] of links) line(sourceNodes.get(from), targetNodes.get(to));
    if (chosen && cursor) line(chosen, null, [cursor.clientX - bounds.left, cursor.clientY - bounds.top]);
  }

  function choose(node) {
    if (chosen) mark(chosen, false);
    chosen = node;
    if (node) mark(node, true);
  }

  function connect(origin, destination) {
    links.set(origin.dataset.from, destination.dataset.to);
    origin.setAttribute('aria-label', origin.textContent + ' relié à ' + destination.textContent);
    origin.classList.add('linked');
    choose(null);
    draw();
    context.say(origin.textContent + ' → ' + destination.textContent + '.');
  }

  for (const item of context.order(data.items)) {
    const from = tile(item, 'match-node link-from gesture-source', () => choose(chosen === from ? null : from));
    from.dataset.from = item.id;
    mark(from, false);
    sourceNodes.set(item.id, from);
    left.append(from);
  }
  for (const item of context.order(data.targets)) {
    const to = tile(item, 'match-node link-to', () => {
      if (chosen) connect(chosen, to);
      else context.say('Choisis d’abord un objet à gauche.');
    });
    to.dataset.to = item.id;
    targetNodes.set(item.id, to);
    right.append(to);
  }
  workspace.append(canvas, left, right);
  area.append(workspace, button('Vérifier les liens', 'primary verify', () => {
    if (links.size !== data.items.length) return context.say('Relie chaque objet de gauche avant de vérifier.');
    if (data.items.every(item => links.get(item.id) === item.target)) context.win();
    else context.say(data.feedback, 'hint');
  }));
  const observer = new ResizeObserver(draw);
  observer.observe(workspace);
  context.signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  bindGesture(workspace, {
    source: '[data-from]', target: '[data-to]',
    start(origin) { choose(origin); },
    move(point) { cursor = point; draw(); },
    finish(origin, destination) {
      cursor = null;
      if (destination) connect(origin, destination);
      else {
        choose(null);
        draw();
        context.say('Le lien a été annulé. Relâche sur un objet à droite pour le tracer.');
      }
    }
  });
}

function tree(area, data, context) {
  const files = new VirtualFiles(data.entries);
  const path = el('p', 'path', 'Chemin · ' + files.get(files.root).name);
  path.setAttribute('aria-live', 'polite');
  const goals = data.goals ?? [{ id: data.target }];
  const objective = el('p', 'objective');
  let step = 0;

  function showObjective() {
    if (!data.goals) return;
    objective.textContent = step === goals.length
      ? '✓ ' + step + ' fichiers retrouvés'
      : (step + 1) + ' sur ' + goals.length + ' · ' + goals[step].prompt;
  }

  function updatePath(entry) {
    path.textContent = 'Chemin · ' + files.path(entry.id).map(part => part.name).join(' → ');
  }

  function branch(entry, open = false) {
    const row = el('li', 'branch');
    const isFolder = entry.type === 'folder';
    const bar = tile(entry, 'tree-button', () => {
      if (!isFolder) {
        updatePath(entry);
        if (step === goals.length) return;
        if (entry.id !== goals[step].id) return context.say(data.feedback, 'hint');
        step++;
        showObjective();
        if (step === goals.length) context.win();
        else context.say('✓ ' + entry.name + ' retrouvé. ' + goals[step].prompt, 'success');
        return;
      }
      children.hidden = !children.hidden;
      bar.setAttribute('aria-expanded', String(!children.hidden));
      updatePath(entry);
      if (!children.hidden && !children.children.length) context.say('Ce dossier est vide.');
    });
    const children = el('ul', 'branches');
    row.append(bar);
    if (isFolder) {
      children.id = 'branche-' + entry.id;
      children.hidden = !open;
      bar.setAttribute('aria-expanded', String(open));
      bar.setAttribute('aria-controls', children.id);
      for (const child of files.children(entry.id)) children.append(branch(child));
      row.append(children);
    }
    return row;
  }

  const root = el('ul', 'branches tree-root');
  root.append(branch(files.get(files.root), true));
  if (data.goals) {
    showObjective();
    area.append(objective);
  }
  area.append(path, root);
}

Object.assign(Atelier, {
  el, icon, button, tile, shuffled,
  renderers: { select: selection, sort: sorting, match: matching, tree }
});
