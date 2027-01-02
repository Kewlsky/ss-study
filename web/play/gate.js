/* Level X · PLAY and BLITZ: a secret of the app. This page opens only after its quest (Level X, Secrets),
   and PLAY and BLITZ open apart: PLAY here, BLITZ with #blitz. To change, go back to Level X and pick the other.
   Made by tools/build_web.py from the PC page in play/. */
(function () {
  var FILES = ["../assets/catalog.js", "../assets/exam.js", "../assets/ospe.js", "lab.js", "labs/stomach-anat.js", "labs/stomach-histo.js", "labs/stomach-cell.js", "labs/stomach-micro.js", "labs/stomach-patho.js", "term-links.js", "modes.js", "pilot/stomach-errors.js", "pilot/stomach-cases.js", "pilot/stomach-more.js", "play.js", "blitz-fx.js", "blitz.js"], BZ = ['blitz-fx.js', 'blitz.js'];
  var m = {}; try { m = (JSON.parse(localStorage.getItem('ss-study-hub-v1') || '{}').hunt || {}).m || {}; } catch (e) {}
  var mode = location.hash === '#blitz' ? 'blitz' : 'play', name = mode === 'blitz' ? 'BLITZ' : 'PLAY';
  window.LXGATE = { mode: mode };
  document.title = 'Level X · ' + name;
  var bar = document.createElement('div'), back = document.createElement('a');   // a slim bar on top: the way back to Level X
  bar.setAttribute('style', 'position:fixed;left:0;right:0;top:0;z-index:40;box-sizing:border-box;display:flex;align-items:center;gap:10px;height:calc(40px + env(safe-area-inset-top));padding:env(safe-area-inset-top) 12px 0;background:#0d0a20e8;border-bottom:1px solid #ffffff1a;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font:700 12px/1 system-ui,sans-serif;color:#b9b2e6;letter-spacing:.14em');
  back.href = '../index.html'; back.textContent = '\u2190 Level X'; back.setAttribute('aria-label', 'Back to Level X');
  back.setAttribute('style', 'padding:7px 12px;border-radius:99px;color:#f3efff;background:#ffffff14;border:1px solid #ffffff2e;text-decoration:none;letter-spacing:0');
  bar.appendChild(back); bar.appendChild(document.createTextNode(name));
  document.body.appendChild(bar);
  document.body.style.paddingTop = 'calc(40px + env(safe-area-inset-top))';
  if (!m[mode]) {
    document.getElementById('app').innerHTML = '<div style="max-width:420px;margin:18vh auto 0;padding:0 22px;text-align:center;font-family:system-ui,sans-serif;color:#ece8ff">' +
      '<div style="font-size:52px">\ud83d\udd12</div><h1 style="font-size:28px;margin:10px 0 8px">' + name + ' is locked</h1>' +
      '<p style="line-height:1.5;color:#b9b2e6">It opens after its quest. In Level X, open <b>Secrets</b> and follow the ' + name + ' quest.</p>' +
      '<p><a href="../index.html" style="display:inline-block;margin-top:14px;padding:12px 20px;border-radius:14px;background:#8f7bff;color:#fff;font-weight:700;text-decoration:none">Back to Level X</a></p></div>';
    return;
  }
  FILES.forEach(function (f) {
    if (mode === 'play' && BZ.indexOf(f) >= 0) return;   // PLAY has no BLITZ in it (no switch)
    var s = document.createElement('script'); s.src = f; s.async = false; document.body.appendChild(s);
  });
})();
