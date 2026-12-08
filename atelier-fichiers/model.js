class VirtualFiles {
  #entries = new Map();
  #initial;

  constructor(entries) {
    this.#initial = entries.map(entry => Object.freeze({ ...entry }));
    this.root = this.#initial.find(entry => entry.parent === null)?.id;
    this.reset();
    if (this.#entries.size !== entries.length || this.get(this.root)?.type !== 'folder') {
      throw new Error('Arborescence invalide : identifiants en double ou racine manquante.');
    }
    for (const entry of this.#initial) {
      if (!['folder', 'file'].includes(entry.type) || (entry.id !== this.root &&
          (this.get(entry.parent)?.type !== 'folder' || this.path(entry.id)[0]?.id !== this.root))) {
        throw new Error('Arborescence invalide : élément sans parent valide ou cycle.');
      }
    }
  }

  reset() {
    this.#entries = new Map(this.#initial.map(entry => [entry.id, entry]));
  }

  get(id) {
    return this.#entries.get(id);
  }

  children(parent) {
    return [...this.#entries.values()].filter(entry => entry.parent === parent);
  }

  path(id) {
    const ancestors = [];
    const seen = new Set();
    for (let entry = this.get(id); entry; entry = this.get(entry.parent)) {
      if (seen.has(entry.id)) return [];
      seen.add(entry.id);
      ancestors.unshift(entry);
    }
    return ancestors;
  }

  move(id, parent) {
    const entry = this.get(id);
    if (!entry || id === this.root || this.get(parent)?.type !== 'folder' ||
        this.path(parent).some(ancestor => ancestor.id === id)) return false;
    this.#entries.set(id, Object.freeze({ ...entry, parent }));
    return true;
  }
}

function shuffled(values, random = Math.random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

Object.assign(globalThis.Atelier ??= {}, { VirtualFiles, shuffled });
