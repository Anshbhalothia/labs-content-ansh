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
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// may block */ }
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
    if (!hasWebGL()) {
      document.querySelectorAll('.v3d').forEach((v) => { v.innerHTML = '<p style="padding:20px">Sorry — this lab needs WebGL, which is not available in this browser.</p>'; });
      return;
    }
    Lab.init();
    Lab.order.forEach((id) => Lab.tabs[id].bindUI && Lab.tabs[id].bindUI());
    wire();
    const start = (location.hash || '').slice(1);
    selectTab(Lab.tabs[start] ? start : 'explore');
  });
})();
