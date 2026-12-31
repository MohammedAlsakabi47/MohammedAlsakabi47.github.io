// Comparisons, audio and the BibTeX copy button for paper pages.
(function () {
  function each(list, run) { Array.prototype.forEach.call(list, run); }

  // Calls change(side, button) when a method is chosen under a comparison.
  function picks(box, change) {
    each(box.querySelectorAll('.picks-side'), function (group) {
      var now = group.querySelector('.picks-now');
      var buttons = group.querySelectorAll('button');
      each(buttons, function (button) {
        button.addEventListener('click', function () {
          each(buttons, function (other) {
            other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
          });
          now.innerHTML = button.innerHTML;
          now.appendChild(document.createTextNode(' ' + button.getAttribute('data-score')));
          change(group.getAttribute('data-side'), button);
        });
      });
    });
  }

  // Swaps the method in a path or description: ".../cat-finer.webp" to ".../cat-siren.webp".
  function swapImage(image, button, from) {
    var name = button.getAttribute('data-file');
    var poster = image.tagName === 'VIDEO';
    var source = image.getAttribute(poster ? 'poster' : 'src');
    image.setAttribute(poster ? 'poster' : 'src', source.replace(from + '.webp', name + '.webp'));
    var text = poster ? 'aria-label' : 'alt';
    image.setAttribute(text, image.getAttribute(text).replace(/, [^,]*$/, ', ' + button.getAttribute('data-name')));
  }
  function chosen(box, side) {
    return box.querySelector('[data-side="' + side + '"] [aria-pressed="true"]');
  }

  // Lets people drag the divider of a comparison, or move it with the arrow keys.
  function divider(view) {
    var range = view.querySelector('.compare-range');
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
      if (event.target.closest('button')) { return; }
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
    function stop() {
      start = null;
      dragging = false;
      view.classList.remove('sliding');
    }
    view.addEventListener('pointerup', function (event) {
      if (start) { follow(event); }
      stop();
    });
    view.addEventListener('pointercancel', stop);
    range.addEventListener('input', function () { set(Number(range.value)); });
  }

  each(document.querySelectorAll('.compare'), function (box) {
    var view = box.querySelector('.compare-view');
    var media = { left: box.querySelector('.compare-left'), right: box.querySelector('.compare-right') };
    var file = { left: chosen(box, 'left').getAttribute('data-file'), right: chosen(box, 'right').getAttribute('data-file') };
    divider(view);

    var video = media.left.tagName === 'VIDEO' ? pair(view, media) : null;
    picks(box, function (side, button) {
      swapImage(media[side], button, file[side]);
      var next = button.getAttribute('data-file');
      if (video) { video.change(media[side], file[side], next); }
      file[side] = next;
    });
    box.classList.add('ready');
  });

  // Plays the two videos of a comparison together, on a loop.
  function pair(view, media) {
    var button = view.querySelector('.compare-play');
    var icon = button.querySelector('i');
    var both = [media.left, media.right];
    var playing = false;
    var turn = 0;

    function show() {
      icon.className = 'fas ' + (playing ? 'fa-pause' : 'fa-play');
      button.setAttribute('aria-label', playing ? 'Pause both videos' : 'Play both videos');
    }
    function pause() {
      playing = false;
      turn++;
      both.forEach(function (video) { video.pause(); });
      show();
    }
    function ready(video) {
      return new Promise(function (done, fail) {
        if (video.readyState > 2 && !video.seeking) { done(); return; }
        ['canplay', 'seeked'].forEach(function (type) {
          video.addEventListener(type, function () { if (video.readyState > 2 && !video.seeking) { done(); } });
        });
        video.addEventListener('error', fail, { once: true });
        if (video.preload === 'none') { video.preload = 'auto'; video.load(); }
      });
    }
    // Waits until both have loaded, so that they start on the same frame.
    function play(time) {
      var mine = ++turn;
      playing = true;
      show();
      both.forEach(function (video) { video.pause(); });
      Promise.all(both.map(ready)).then(function () {
        both.forEach(function (video) { video.currentTime = time; });
        return Promise.all(both.map(ready));
      }).then(function () {
        if (mine !== turn) { return; }
        return Promise.all(both.map(function (video) { return video.play(); }));
      }).catch(function () { if (mine === turn) { pause(); } });
    }
    button.addEventListener('click', function () {
      if (playing) { pause(); } else { play(media.right.currentTime); }
    });
    media.right.addEventListener('ended', function () { if (playing) { play(0); } });
    media.right.addEventListener('timeupdate', function () {
      if (playing && !media.right.ended && Math.abs(media.left.currentTime - media.right.currentTime) > 0.05) {
        media.left.currentTime = media.right.currentTime;
      }
    });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        if (playing && !entries[0].isIntersecting) { pause(); }
      }).observe(view);
    }
    return {
      change: function (video, from, to) {
        var other = video === media.left ? media.right : media.left;
        var time = other.currentTime;
        var resume = playing;
        // Once a clip has been opened, keep the new one on the same frame instead of its poster.
        video.preload = time > 0 || resume ? 'auto' : 'none';
        video.src = video.getAttribute('src').replace(from + '.mp4', to + '.mp4');
        if (resume) { play(time); } else if (time > 0) {
          video.addEventListener('loadeddata', function () { video.currentTime = time; }, { once: true });
        }
      }
    };
  }

  each(document.querySelectorAll('.listen'), function (box) {
    var curves = JSON.parse(box.getAttribute('data-curves'));
    var view = box.querySelector('.compare-view');
    var rows = box.querySelectorAll('.listen-row');
    var audio = new Audio();
    var active = null;
    var place = 0;
    var most = Math.max.apply(null, curves.gt.map(Math.abs)) * 1.08;
    audio.preload = 'none';

    function draw(svg, file) {
      svg.querySelector('polyline').setAttribute('points', curves[file].map(function (value, i) {
        return i + ',' + (50 - value / most * 50).toFixed(1);
      }).join(' '));
    }
    // Shows a method's curve on its side of the divider: others left, ours right.
    function pick(row) {
      var side = row.getAttribute('data-side');
      if (!side) { return; }
      each(rows, function (other) {
        if (other.getAttribute('data-side') === side) { other.classList.toggle('picked', other === row); }
      });
      var svg = view.querySelector('.compare-' + side);
      svg.setAttribute('class', 'compare-' + side + ' ' + row.getAttribute('data-file'));
      draw(svg, row.getAttribute('data-file'));
      box.querySelector('[data-now="' + side + '"]').innerHTML = row.querySelector('.method').outerHTML;
    }
    function show() {
      each(rows, function (row) {
        var on = row === active && !audio.paused;
        var button = row.querySelector('button');
        button.querySelector('i').className = 'fas ' + (on ? 'fa-pause' : 'fa-play');
        button.setAttribute('aria-label', (on ? 'Pause ' : 'Play ') + row.getAttribute('data-name'));
        button.style.setProperty('--done', row === active ? place / (audio.duration || 10) * 100 + '%' : '0%');
      });
    }
    // Every clip starts where the last one was, so that the same word is easy to compare.
    function play(row) {
      var from = place;
      active = row;
      audio.src = box.getAttribute('data-audio') + row.getAttribute('data-file') + '.mp3';
      audio.addEventListener('loadedmetadata', function () {
        audio.currentTime = from < audio.duration - 0.3 ? from : 0;
      }, { once: true });
      audio.play().catch(show);
    }
    each(rows, function (row) {
      row.querySelector('button').addEventListener('click', function () {
        if (row === active && !audio.paused) { audio.pause(); return; }
        pick(row);
        play(row);
      });
    });
    ['play', 'pause'].forEach(function (type) { audio.addEventListener(type, show); });
    audio.addEventListener('ended', function () { place = 0; show(); });
    audio.addEventListener('timeupdate', function () {
      if (audio.seeking || audio.paused || !audio.currentTime) { return; }
      place = audio.currentTime;
      show();
    });

    draw(view.querySelector('.listen-gt'), 'gt');
    ['left', 'right'].forEach(function (side) {
      var name = box.querySelector('[data-now="' + side + '"]').textContent;
      each(rows, function (row) { if (row.getAttribute('data-name') === name) { pick(row); } });
    });
    divider(view);
    box.classList.add('ready');
  });

  // Result tables: show one group at a time.
  each(document.querySelectorAll('.results'), function (box) {
    var buttons = box.querySelectorAll('.results-picks button');
    var groups = box.querySelectorAll('.results-group');
    function show(index) {
      each(buttons, function (button, i) { button.setAttribute('aria-pressed', i === index ? 'true' : 'false'); });
      each(groups, function (group, i) { group.hidden = i !== index; });
    }
    each(buttons, function (button, i) { button.addEventListener('click', function () { show(i); }); });
    show(0);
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
