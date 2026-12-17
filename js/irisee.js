/* Irisée JS */
/* Bouton clair/sombre : <button data-ir-theme-toggle aria-label="Thème sombre"></button>
   Chargez ce fichier dans <head>, sans defer, pour éviter un flash du mauvais thème. */
(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme || (system.matches ? 'dark' : 'light')) === 'dark';
  const sync = () => {
    for (const b of document.querySelectorAll('[data-ir-theme-toggle]')) b.setAttribute('aria-pressed', isDark());
  };
  const apply = theme => {
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
    sync();
  };

  // localStorage peut être refusé (navigation privée, réglages) : le bouton marche alors sans mémoire
  try { apply(localStorage.getItem('ir-theme')); } catch {}

  document.addEventListener('click', e => {
    if (!e.target.closest('[data-ir-theme-toggle]')) return;
    const theme = isDark() ? 'light' : 'dark';
    apply(theme);
    try { localStorage.setItem('ir-theme', theme); } catch {}
  });
  document.addEventListener('DOMContentLoaded', sync);
  system.addEventListener('change', sync);
  addEventListener('storage', e => { if (e.key === 'ir-theme') apply(e.newValue); }); // autres onglets
})();

/* Erreurs de formulaire : <form data-ir-validate>. Les règles sont celles du HTML
   (required, type="email", minlength, pattern...). Message personnalisé : data-ir-error="...".
   Sans JavaScript, le navigateur affiche ses bulles habituelles. Vérifiez toujours aussi côté serveur. */
(() => {
  const FIELDS = 'input, select, textarea';
  const watched = f => f.matches?.(FIELDS) && f.willValidate && f.form?.matches('[data-ir-validate]');
  // les boutons radio d'un même nom partagent un seul message
  const group = f => f.type === 'radio' && f.name
    ? [...f.form.querySelectorAll('input[type="radio"]')].filter(r => r.name === f.name) : [f];
  let serial = 0;

  const clear = f => {
    for (const x of group(f)) {
      const id = x.dataset.irErrorId;
      x.removeAttribute('aria-invalid');
      if (!id) continue;
      document.getElementById(id)?.remove();
      const rest = (x.getAttribute('aria-describedby') || '').split(' ').filter(t => t && t !== id).join(' ');
      rest ? x.setAttribute('aria-describedby', rest) : x.removeAttribute('aria-describedby');
      delete x.dataset.irErrorId;
    }
  };

  const update = f => {
    if (f.validity.valid) return clear(f);
    const all = group(f), last = all[all.length - 1];
    let id = all[0].dataset.irErrorId, box = id && document.getElementById(id);
    if (!box) {
      id = 'ir-error-' + ++serial;
      box = document.createElement('small');
      box.id = id;
      box.className = 'ir-error';
      const field = last.closest('.ir-field');
      field ? field.append(box) : (last.closest('label') || last).after(box);
    }
    box.textContent = f.dataset.irError || f.validationMessage;
    for (const x of all) {
      x.setAttribute('aria-invalid', 'true');
      if (x.dataset.irErrorId === id) continue;
      x.dataset.irErrorId = id;
      x.setAttribute('aria-describedby', [x.getAttribute('aria-describedby'), id].filter(Boolean).join(' '));
    }
  };

  // à l'envoi, le navigateur signale chaque champ faux : on remplace sa bulle par notre message
  document.addEventListener('invalid', e => {
    const f = e.target;
    if (!watched(f)) return;
    e.preventDefault();
    update(f);
    if (f === [...f.form.querySelectorAll(FIELDS)].find(x => x.willValidate && !x.validity.valid)) f.focus();
  }, true);
  // en quittant un champ rempli, puis à chaque frappe tant qu'il est faux
  document.addEventListener('focusout', e => { if (watched(e.target) && e.target.value && !/checkbox|radio/.test(e.target.type)) update(e.target); });
  for (const type of ['input', 'change'])
    document.addEventListener(type, e => { if (watched(e.target) && e.target.dataset.irErrorId) update(e.target); });
  document.addEventListener('reset', e => { if (e.target.matches('[data-ir-validate]')) e.target.querySelectorAll(FIELDS).forEach(clear); });
})();

/* Alertes fermables : <button data-ir-close aria-label="Fermer"></button> dans une .ir-alert */
document.addEventListener('click', e => {
  const button = e.target.closest('[data-ir-close]');
  const box = button?.closest('.ir-alert');
  if (!box || box.dataset.irClosing) return;
  box.dataset.irClosing = 'true';
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
  box.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.96)' }], { duration, fill: 'forwards' }).finished.then(() => {
    // au clavier, le focus passe à la croix suivante (ou précédente) au lieu de se perdre
    const all = [...document.querySelectorAll('[data-ir-close]')], i = all.indexOf(button);
    const next = all[i + 1] || all[i - 1];
    const hadFocus = box.contains(document.activeElement);
    box.remove();
    if (hadFocus) next?.focus();
  });
});

/* Menu mobile : <button data-ir-menu> juste avant la liste <ul> de la navigation.
   Sans JavaScript, le bouton reste caché et la liste reste visible. */
(() => {
  const set = (button, open) => button.setAttribute('aria-expanded', open);
  const opened = () => [...document.querySelectorAll('[data-ir-menu][aria-expanded="true"]')];
  const init = () => document.querySelectorAll('[data-ir-menu]').forEach(b => {
    set(b, false);
    // l'animation n'est activée qu'après le premier affichage, sinon le volet glisse au chargement
    requestAnimationFrame(() => requestAnimationFrame(() => { b.dataset.irReady = ''; }));
  });
  // chargé en retard (async), DOMContentLoaded est déjà passé
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
  // au clavier, sortir de la navigation referme le menu
  document.addEventListener('focusin', e => { for (const b of opened()) if (!b.parentElement.contains(e.target)) set(b, false); });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-ir-menu]');
    if (button) return set(button, button.getAttribute('aria-expanded') !== 'true');
    // un clic sur un lien du menu, ou en dehors de la navigation, le referme
    for (const b of opened()) if (e.target.closest('a') || !b.parentElement.contains(e.target)) set(b, false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    for (const b of opened()) { set(b, false); b.focus(); }
  });
})();

/* Fenêtre modale : <button data-ir-open="id"> ouvre <dialog id="id" class="ir-modal">.
   Échap, le retour du focus et la fermeture par <form method="dialog"> sont natifs. */
(() => {
  let downOn; // un glissé commencé dans la fenêtre et relâché dehors ne doit pas la fermer
  document.addEventListener('pointerdown', e => { downOn = e.target; });
  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-ir-open]');
    if (opener) return document.getElementById(opener.dataset.irOpen)?.showModal();
    const dialog = e.target;
    if (!dialog.matches('dialog.ir-modal') || downOn !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const outside = e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
    if (outside) dialog.close(); // clic sur le fond assombri
  });
})();

/* Tri de tableau : <table data-ir-sort>. Un clic sur un titre trie la colonne, un second inverse.
   data-ir-nosort sur un <th> l'exclut ; data-ir-value sur une cellule remplace son texte pour le tri.
   shortcut: trie le premier <tbody>, sans cellules fusionnées ni pagination côté serveur. */
(() => {
  const init = () => {
    for (const th of document.querySelectorAll('table[data-ir-sort] > thead th:not([data-ir-nosort])')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ir-sort';
      button.append(...th.childNodes);
      th.append(button);
    }
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
  // "1 200,50 €" et "09/12/2026" deviennent des nombres ; sinon null
  const number = s => {
    const date = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (date) return Number(date[3] + date[2].padStart(2, '0') + date[1].padStart(2, '0'));
    const n = s.replace(/[\s€$£%]/g, '').replace(',', '.');
    return n && Number.isFinite(Number(n)) ? Number(n) : null;
  };
  document.addEventListener('click', e => {
    const th = e.target.closest('.ir-sort')?.parentElement;
    const table = th?.closest('table[data-ir-sort]');
    if (!table?.tBodies[0]) return;
    const direction = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const other of th.parentElement.cells) other.removeAttribute('aria-sort');
    th.setAttribute('aria-sort', direction);
    const rows = [...table.tBodies[0].rows].map(row => {
      const cell = row.cells[th.cellIndex];
      return { row, text: (cell?.dataset.irValue ?? cell?.textContent ?? '').trim() };
    });
    const numeric = rows.every(r => !r.text || number(r.text) !== null);
    const sign = direction === 'ascending' ? 1 : -1;
    rows.sort((a, b) => {
      if (!a.text || !b.text) return !a.text - !b.text; // les cases vides restent en bas
      return sign * (numeric ? number(a.text) - number(b.text) : a.text.localeCompare(b.text, undefined, { numeric: true, sensitivity: 'base' }));
    });
    table.tBodies[0].append(...rows.map(r => r.row));
  });
})();

/* Onglets : <div data-ir-tabs> avec <ul class="ir-tablist"> de liens "#id", puis les blocs portant ces id.
   Sans JavaScript, ce sont des liens ordinaires et tous les blocs restent visibles. */
(() => {
  const tabsOf = list => [...list.querySelectorAll('[role="tab"]')];
  const panelOf = tab => document.getElementById(tab.getAttribute('aria-controls'));
  // position de l'onglet actif, pour les indicateurs qui glissent
  const place = list => {
    const tab = list.querySelector('[aria-selected="true"]');
    if (!tab) return;
    list.style.setProperty('--ir-tab-x', tab.offsetLeft + 'px');
    list.style.setProperty('--ir-tab-w', tab.offsetWidth + 'px');
  };
  const select = tab => {
    const list = tab.closest('[role="tablist"]');
    for (const t of tabsOf(list)) {
      t.setAttribute('aria-selected', t === tab);
      t.tabIndex = t === tab ? 0 : -1;
      panelOf(t).hidden = t !== tab;
    }
    place(list);
  };
  const init = () => {
    for (const root of document.querySelectorAll('[data-ir-tabs]')) {
      const list = root.querySelector('.ir-tablist');
      const links = [...list.querySelectorAll('a[href^="#"]')].filter(a => document.getElementById(a.hash.slice(1)));
      if (!links.length) continue;
      list.setAttribute('role', 'tablist');
      for (const a of links) {
        const panel = document.getElementById(a.hash.slice(1));
        a.parentElement.setAttribute('role', 'presentation');
        a.setAttribute('role', 'tab');
        a.setAttribute('aria-controls', panel.id);
        a.id ||= panel.id + '-onglet';
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', a.id);
        panel.tabIndex = 0;
      }
      // l'adresse peut désigner un onglet précis (page.html#avis)
      select(links.find(a => a.hash === location.hash) || links[0]);
      new ResizeObserver(() => place(list)).observe(list);
      // le glissement n'est activé qu'après le premier affichage
      requestAnimationFrame(() => requestAnimationFrame(() => { list.dataset.irReady = ''; }));
    }
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
  document.addEventListener('click', e => {
    const tab = e.target.closest('[role="tab"][aria-controls]');
    if (!tab?.closest('[data-ir-tabs]')) return;
    e.preventDefault();
    select(tab);
  });
  document.addEventListener('keydown', e => {
    const tab = e.target.closest?.('[data-ir-tabs] [role="tab"]');
    if (!tab) return;
    const all = tabsOf(tab.closest('[role="tablist"]')), i = all.indexOf(tab);
    const next = { ArrowRight: all[(i + 1) % all.length], ArrowLeft: all[(i - 1 + all.length) % all.length], Home: all[0], End: all[all.length - 1], ' ': tab }[e.key];
    if (!next) return;
    e.preventDefault();
    select(next);
    next.focus();
  });
})();

/* Formulaire par étapes : <form data-ir-steps> avec <ol class="ir-steps">, des <fieldset data-ir-step>,
   des boutons data-ir-prev et data-ir-next (écrits avec hidden) et le bouton d'envoi.
   Sans JavaScript, toutes les étapes restent visibles et le formulaire s'envoie normalement.
   Ce découpage n'est qu'un confort : le serveur doit tout revérifier. */
(() => {
  const stepsOf = form => [...form.querySelectorAll('[data-ir-step]')];
  const currentOf = form => stepsOf(form).findIndex(s => !s.hidden);
  const show = (form, index, focus) => {
    const steps = stepsOf(form), last = steps.length - 1;
    steps.forEach((step, i) => { step.hidden = i !== index; });
    form.querySelectorAll('.ir-steps > li').forEach((li, i) => {
      i === index ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current');
      li.toggleAttribute('data-ir-done', i < index);
    });
    form.querySelectorAll('[data-ir-prev]').forEach(b => { b.hidden = index === 0; });
    form.querySelectorAll('[data-ir-next]').forEach(b => { b.hidden = index === last; });
    form.querySelectorAll('[type="submit"], button:not([type])').forEach(b => { b.hidden = index !== last; });
    form.querySelectorAll('[data-ir-step-count]').forEach(el => { el.textContent = `Étape ${index + 1} sur ${steps.length}`; });
    form.style.setProperty('--ir-step', index);
    form.style.setProperty('--ir-step-total', steps.length);
    if (focus) { steps[index].tabIndex = -1; steps[index].focus(); }
  };
  // avance seulement si les champs de l'étape sont valides
  const next = form => {
    const index = currentOf(form);
    const wrong = [...stepsOf(form)[index].querySelectorAll('input, select, textarea')].filter(f => f.willValidate && !f.checkValidity());
    if (wrong.length) {
      form.matches('[data-ir-validate]') ? wrong[0].focus() : wrong[0].reportValidity();
    } else if (index < stepsOf(form).length - 1) show(form, index + 1, true);
  };
  const init = () => document.querySelectorAll('form[data-ir-steps]').forEach(form => { if (stepsOf(form).length) show(form, 0); });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-ir-next], [data-ir-prev]');
    const form = button?.closest('form[data-ir-steps]');
    if (!form) return;
    button.hasAttribute('data-ir-next') ? next(form) : show(form, Math.max(currentOf(form) - 1, 0), true);
  });
  // Entrée dans un champ passe à l'étape suivante au lieu d'envoyer un formulaire incomplet
  document.addEventListener('keydown', e => {
    const form = e.target.closest?.('form[data-ir-steps]');
    if (!form || e.key !== 'Enter' || !e.target.matches('input') || e.target.matches('[type="submit"], [type="button"], [type="reset"]')) return;
    if (currentOf(form) === stepsOf(form).length - 1) return;
    e.preventDefault();
    next(form);
  });
  document.addEventListener('reset', e => { if (e.target.matches('form[data-ir-steps]')) show(e.target, 0); });
})();
