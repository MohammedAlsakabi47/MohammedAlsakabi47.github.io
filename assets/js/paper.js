// Comparison slider and BibTeX copy button for paper pages.
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.compare'), function (box) {
    var view = box.querySelector('.compare-view');
    var top = box.querySelector('.compare-top');
    var range = box.querySelector('.compare-range');
    var label = box.querySelector('.compare-left');
    var buttons = box.querySelectorAll('.compare-pick button');
    var start = null;
    var dragging = false;

    function set(percent) {
      percent = Math.max(0, Math.min(100, percent));
      view.style.setProperty('--pos', percent + '%');
      range.value = percent;
      view.dispatchEvent(new Event('slide'));
    }
    function follow(event) {
      var rect = view.getBoundingClientRect();
      set((event.clientX - rect.left) / rect.width * 100);
    }

    // Runs before the 3D view sees the event. There, only drags that start near the divider move it.
    view.addEventListener('pointerdown', function (event) {
      if (view.classList.contains('turning')) {
        var bar = view.querySelector('.compare-bar').getBoundingClientRect();
        var near = Math.abs(event.clientX - bar.left) < 24;
        view.classList.toggle('sliding', near);
        if (!near) { return; }
      }
      start = event;
      // A finger may be about to scroll the page, so wait to see which way it goes.
      dragging = event.pointerType === 'mouse' || event.target.className === 'compare-bar' || view.classList.contains('turning');
      if (dragging) { event.preventDefault(); view.setPointerCapture(event.pointerId); follow(event); }
    }, true);
    view.addEventListener('pointermove', function (event) {
      if (!start) { return; }
      var dx = Math.abs(event.clientX - start.clientX);
      var dy = Math.abs(event.clientY - start.clientY);
      if (!dragging && dx > 6 && dx > dy) { dragging = true; }
      if (dragging) { follow(event); }
    });
    view.addEventListener('pointerup', function (event) {
      if (start) { follow(event); }
      start = null;
      dragging = false;
      view.classList.remove('sliding');
    });
    view.addEventListener('pointercancel', function () { start = null; dragging = false; view.classList.remove('sliding'); });
    range.addEventListener('input', function () { set(Number(range.value)); });

    Array.prototype.forEach.call(buttons, function (button) {
      button.addEventListener('click', function () {
        Array.prototype.forEach.call(buttons, function (other) {
          other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
        });
        top.src = button.getAttribute('data-src');
        top.alt = button.getAttribute('data-alt');
        label.innerHTML = button.innerHTML;
        if (button.getAttribute('data-score')) {
          label.appendChild(document.createTextNode(' ' + button.getAttribute('data-score')));
        }
      });
    });
    box.classList.add('ready');
  });

  // Play one clip at a time.
  var clips = document.querySelectorAll('.paper audio');
  Array.prototype.forEach.call(clips, function (clip) {
    clip.addEventListener('play', function () {
      Array.prototype.forEach.call(clips, function (other) { if (other !== clip) { other.pause(); } });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.paper-bibtex button'), function (button) {
    button.addEventListener('click', function () {
      var text = button.parentNode.querySelector('pre').innerText;
      navigator.clipboard.writeText(text).then(function () {
        button.textContent = 'Copied';
        setTimeout(function () { button.textContent = 'Copy BibTeX'; }, 2000);
      });
    });
  });
})();
