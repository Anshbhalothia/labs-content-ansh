/* App bootstrap: tabs, control buttons, keyboard support */
(function () {
  'use strict';
  const $ = Lab.$;

  function hasWebGL() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }

  function selectTab(id, focus) {
    document.querySelectorAll('.tabs [role="tab"]').forEach((b) => {
      const on = b.dataset.page === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
      if (on) { const nav = b.parentNode; if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2; }
      $(b.getAttribute('aria-controls')).hidden = !on;
    });
    const cap = $('inset-cap');
    if (cap) cap.hidden = id !== 'conduct';
    Lab.activate(id);
    try { history.replaceState(null, '', '#tab-' + id); } catch (e) { /* file:// may block */ }
  }

  function wire() {
    const tabs = Array.from(document.querySelectorAll('.tabs [role="tab"]'));
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => selectTab(b.dataset.page));
      b.addEventListener('keydown', (e) => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); selectTab(tabs[j].dataset.page, true); }
      });
    });
    // control buttons present in every tab's Controls card
    document.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = Lab.active;
        if (!t) return;
        switch (b.dataset.act) {
          case 'play': Lab.setRunning(!t.state.running); break;
          case 'reset': Lab.resetTab(); break;
          case 'auto': Lab.setMode(t.state.mode === 'auto' ? 'manual' : 'auto'); break;
          case 'zin': Lab.zoom(0.8); break;
          case 'zout': Lab.zoom(1.25); break;
          case 'view': Lab.resetView(); break;
          case 'labels': document.body.classList.toggle('lab-no-labels'); Lab._forceSync = true; Lab.ui.sync(); break;
        }
      });
    });
  }

  // option groups (buttons with aria-pressed, as in the frame's .molecule-list)
  Lab.radio = function (groupId, attr, cb) {
    $(groupId).querySelectorAll(`button[data-${attr}]`).forEach((b) => {
      b.addEventListener('click', () => {
        Lab.setRadio(groupId, attr, b.dataset[attr]);
        cb(b.dataset[attr], true);
      });
    });
  };
  Lab.setRadio = function (groupId, attr, value) {
    $(groupId).querySelectorAll(`button[data-${attr}]`).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset[attr] === value)));
  };

  window.addEventListener('DOMContentLoaded', () => {
    // first tab of this page (do not assume a tab name)
    const first = document.querySelector('.tabs [role="tab"]').dataset.page;
    const start = (location.hash || '').replace(/^#(tab-)?/, '');
    const startId = Lab.tabs[start] ? start : first;
    if (!hasWebGL()) {
      // still show the lesson text; only the 3D view is unavailable
      document.querySelectorAll('.v3d').forEach((v) => { v.innerHTML = '<p style="padding:20px;color:#fff">Sorry — the 3D view needs WebGL, which is not available in this browser.</p>'; });
      document.querySelectorAll('.tabs [role="tab"]').forEach((b) => b.addEventListener('click', () => {
        document.querySelectorAll('.tabs [role="tab"]').forEach((x) => { x.setAttribute('aria-selected', String(x === b)); $(x.getAttribute('aria-controls')).hidden = x !== b; });
      }));
      $(startId).hidden = false;
      return;
    }
    try {
      Lab.init();
      Lab.order.forEach((id) => Lab.tabs[id].bindUI && Lab.tabs[id].bindUI());
      wire();
      selectTab(startId);
    } catch (err) {
      // never leave a blank page: show the lesson and report the problem in the 3D box
      $(startId).hidden = false;
      const v = $(startId).querySelector('.v3d');
      if (v) v.insertAdjacentHTML('beforeend', '<p style="position:absolute;left:16px;bottom:16px;color:#ffd0d8;max-width:90%">3D view could not start: ' + String(err && err.message || err) + '</p>');
      console.error(err);
    }
  });
})();
