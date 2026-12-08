// Les écouteurs sur la fenêtre suivent le geste entre la source et les destinations.
function bindGesture(area, { source, target, start, move, finish }) {
  const threshold = 7;
  area.addEventListener('pointerdown', event => {
    const origin = event.target.closest(source);
    if (!origin || !event.isPrimary || event.button !== 0 || origin.disabled) return;
    const { pointerId, clientX, clientY } = event;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let dragging = false;

    const destination = point => {
      const element = document.elementFromPoint(point.clientX, point.clientY)?.closest(target);
      return element && area.contains(element) && !element.disabled ? element : null;
    };

    function end(point, cancelled) {
      if (point.pointerId !== pointerId) return;
      controller.abort();
      if (!dragging) return;
      // Un geste de déplacement peut être suivi d'un clic synthétique.
      const filter = new AbortController();
      area.addEventListener('click', click => {
        if (click.detail || click.pointerType) {
          click.preventDefault();
          click.stopImmediatePropagation();
        }
      }, { capture: true, once: true, signal: filter.signal });
      area.addEventListener('pointerdown', () => filter.abort(), { capture: true, once: true, signal: filter.signal });
      finish(origin, cancelled ? null : destination(point));
    }

    window.addEventListener('pointermove', point => {
      if (point.pointerId !== pointerId) return;
      if (!dragging && Math.hypot(point.clientX - clientX, point.clientY - clientY) < threshold) return;
      const bounds = area.getBoundingClientRect();
      if (!dragging) {
        dragging = true;
        start(origin);
      }
      if (point.clientX < bounds.left || point.clientX > bounds.right ||
          point.clientY < bounds.top || point.clientY > bounds.bottom) {
        end(point, true);
        return;
      }
      move(point, destination(point));
    }, options);
    window.addEventListener('pointerup', point => end(point, false), options);
    window.addEventListener('pointercancel', point => end(point, true), options);
    window.addEventListener('pointerout', point => {
      if (!point.relatedTarget) end(point, true);
    }, options);
    window.addEventListener('blur', () => end({ pointerId }, true), options);
  });
}

Object.assign(Atelier, { bindGesture });
