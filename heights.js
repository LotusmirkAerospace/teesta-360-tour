/* Height buttons: jump between panos taken over the same spot at different heights.
   Heights = photo metadata altitude minus the drone terrain model directly below, rounded to 10 m. */
(function () {
  var GROUPS = [[{"n": 3, "h": 50, "H": -7.699999999999999}, {"n": 2, "h": 210, "H": -71.6}, {"n": 1, "h": 490, "H": 0.2}], [{"n": 4, "h": 50, "H": 124.6}, {"n": 5, "h": 160, "H": 107.4}], [{"n": 11, "h": 40, "H": 92.3}, {"n": 12, "h": 140, "H": 97.0}, {"n": 9, "h": 240, "H": 59.8}, {"n": 10, "h": 470, "H": 58.9}]];
  var css = '' +
    '#hstack{position:fixed;left:14px;top:50%;transform:translateY(-50%);z-index:20;display:none;flex-direction:column;align-items:stretch;' +
    'gap:6px;padding:8px 6px;border-radius:14px;background:rgba(18,22,26,.42);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);' +
    'box-shadow:0 2px 12px rgba(0,0,0,.25);font-family:"Helvetica Neue",Arial,Helvetica,sans-serif;user-select:none;-webkit-user-select:none}' +
    '#hstack .hcap{font-size:9px;letter-spacing:.14em;color:rgba(255,255,255,.62);text-align:center;margin:0 0 1px}' +
    '#hstack button{all:unset;box-sizing:border-box;min-width:52px;padding:7px 8px;border-radius:9px;text-align:center;cursor:pointer;' +
    'font-size:13px;line-height:1;font-weight:500;color:rgba(255,255,255,.88);background:rgba(255,255,255,.08);transition:background .15s,color .15s}' +
    '#hstack button:hover{background:rgba(255,255,255,.2)}' +
    '#hstack button:focus-visible{outline:2px solid #ff9a1f;outline-offset:1px}' +
    '#hstack button.on{background:#fff;color:#14181c;cursor:default}' +
    '@media (max-width:600px){#hstack{left:10px;padding:6px 5px;gap:5px}#hstack button{min-width:46px;padding:7px 6px;font-size:12px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.id = 'hstack'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Height above ground');
  document.body.appendChild(box);
  var shown = null;
  function api() { return window.tour && tour.player && tour.player.getById ? tour.player : null; }
  function mainList(p) { return p.getById('mainPlayList'); }
  function current(p) { var l = mainList(p); return l ? l.get('selectedIndex') + 1 : 0; }
  function groupOf(n) { for (var i = 0; i < GROUPS.length; i++) for (var j = 0; j < GROUPS[i].length; j++) if (GROUPS[i][j].n === n) return GROUPS[i]; return null; }
  function label(p, n) { try { return mainList(p).get('items')[n - 1].get('media').get('label'); } catch (e) { return ''; } }
  function go(p, from, to) {
    var pp = p.getByClassName('PanoramaPlayer')[0], yaw = null, pitch = null;
    try { yaw = pp.get('yaw'); pitch = pp.get('pitch'); } catch (e) {}
    var item = null, cam = null, ip = null, keep = null;
    try { item = mainList(p).get('items')[to.n - 1]; cam = item.get('camera'); ip = cam.get('initialPosition'); } catch (e) {}
    var y = null;
    if (ip && yaw !== null && from.H !== null && to.H !== null) {
      // open the new height facing the same compass direction: set its start view for this one jump, then put it back
      y = yaw + from.H - to.H; y = ((y + 540) % 360) - 180;
      keep = { yaw: ip.get('yaw'), pitch: ip.get('pitch'), seq: cam.get('initialSequence') };
      cam.set('initialSequence', null); ip.set('yaw', y); if (pitch !== null) ip.set('pitch', pitch);
    }
    tour.setMediaByIndex(to.n - 1);
    if (!keep) return;
    var touched = false, stop = function () { touched = true; };       // the visitor takes over: stop re-aiming at once
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, capture: true }); });
    var t0 = Date.now(), seen = 0, t = setInterval(function () {
      var here = false; try { here = pp.get('panorama') === item.get('media'); } catch (e) {}
      if (here && !seen) seen = Date.now();
      if (here && !touched) { try { pp.set('yaw', y); if (pitch !== null) pp.set('pitch', pitch); } catch (e) {} }   // panos already visited ignore the start view
      if ((seen && Date.now() - seen > 3000) || Date.now() - t0 > 20000 || touched) {
        clearInterval(t); ip.set('yaw', keep.yaw); ip.set('pitch', keep.pitch); cam.set('initialSequence', keep.seq);
      }
    }, 150);
  }
  function render(p, n) {
    var g = groupOf(n);
    if (!g) { box.style.display = 'none'; shown = null; return; }
    var key = g.map(function (s) { return s.n; }).join(',') + ':' + n;
    if (key === shown) return; shown = key;
    var from = null; g.forEach(function (s) { if (s.n === n) from = s; });
    box.innerHTML = '<div class="hcap">HEIGHT</div>';
    g.slice().reverse().forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s.h + ' m';
      b.title = label(p, s.n) + ' (' + s.h + ' m above ground)';
      b.setAttribute('aria-label', b.title);
      if (s.n === n) { b.className = 'on'; b.setAttribute('aria-current', 'true'); }
      else b.addEventListener('click', function () { go(p, from, s); });
      box.appendChild(b);
    });
    box.style.display = 'flex';
  }
  var last = -1;
  setInterval(function () {
    var p = api(); if (!p) return;
    var n; try { n = current(p); } catch (e) { return; }
    if (n !== last) { last = n; render(p, n); }
  }, 300);
})();
