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
    }
    function follow(event) {
      var rect = view.getBoundingClientRect();
      set((event.clientX - rect.left) / rect.width * 100);
    }

    view.addEventListener('pointerdown', function (event) {
      start = event;
      // A finger may be about to scroll the page, so wait to see which way it goes.
      dragging = event.pointerType === 'mouse';
      if (dragging) { event.preventDefault(); view.setPointerCapture(event.pointerId); follow(event); }
    });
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
    });
    view.addEventListener('pointercancel', function () { start = null; dragging = false; });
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
