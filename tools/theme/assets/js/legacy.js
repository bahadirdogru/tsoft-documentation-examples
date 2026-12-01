// Eski tek sayfalık sitenin #p=yol&h=çapa adresleri yeni sayfalara gider.
(function () {
  function legacyHash() {
    if (!/^#p=/.test(location.hash)) return;
    var hp = new URLSearchParams(location.hash.slice(1));
    var src = (hp.get('p') || '').replace('theme/TSoft Block Codes/', 'theme/bloklar/').replace('theme/TSoft Block Varriables/', 'theme/degiskenler/');
    var anchor = hp.get('h') || '';
    if (src === 'tsoft.rest.md') { var mod = anchor.split('-')[0]; src = mod && anchor !== mod ? 'rest/' + mod + '.md' : 'rest/README.md'; }
    fetch('/search-index.json').then(function (r) { return r.json(); }).then(function (d) {
      var hit = d.filter(function (x) { return x.s === src; })[0] || (d.filter(function (x) { return x.s === 'rest/README.md'; })[0]);
      if (hit) location.replace(hit.u + (anchor ? '#' + encodeURIComponent(anchor) : ''));
    });
  }
  legacyHash();
  window.addEventListener('hashchange', legacyHash);
})();
