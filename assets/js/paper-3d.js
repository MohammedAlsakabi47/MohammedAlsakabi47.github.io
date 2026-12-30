// Turns a comparison slider into a 3D view: the same divider, with two meshes instead of two images.
// Meshes are gzipped: vertex and triangle counts, then varint-coded vertex steps and triangle indices.
(function () {
  if (!window.DecompressionStream || !window.WebGL2RenderingContext) { return; }

  var VERTEX = '#version 300 es\n' +
    'in vec3 p; in vec3 n; uniform mat3 turn; uniform vec2 fit; out vec3 v;' +
    'void main() { v = turn * n; vec3 q = turn * p; gl_Position = vec4(q.xy * fit, -q.z * 0.5, 1.0); }';
  var FRAGMENT = '#version 300 es\n' +
    'precision highp float; in vec3 v; out vec4 c;' +
    // The shapes are open where they touch the edge of their grid. A flat color covers those holes.
    'void main() { vec3 n = gl_FrontFacing ? normalize(v) : vec3(0.0, 0.0, 1.0);' +
    'float key = max(dot(n, normalize(vec3(-0.5, 0.6, 0.65))), 0.0);' +
    'float fill = max(dot(n, normalize(vec3(0.8, 0.1, 0.5))), 0.0);' +
    'c = vec4(vec3(0.2 + 0.52 * key + 0.16 * fill), 1.0); }';

  function decode(buffer) {
    var bytes = new Uint8Array(buffer);
    var counts = new DataView(buffer);
    var vertexCount = counts.getUint32(0, true);
    var indexCount = counts.getUint32(4, true) * 3;
    var at = 8;
    function next() {
      var value = 0, shift = 0, byte;
      do { byte = bytes[at++]; value |= (byte & 127) << shift; shift += 7; } while (byte > 127);
      return value >>> 0;
    }
    var points = new Float32Array(vertexCount * 3);
    var normals = new Float32Array(vertexCount * 3);
    var indices = new Uint32Array(indexCount);
    var i, k;
    // Every shape uses one scale and center, so the two sides line up.
    var center = [215.5, 255, 150];
    for (k = 0; k < 3; k++) {
      var sum = 0;
      for (i = 0; i < vertexCount; i++) {
        var step = next();
        sum += (step >>> 1) ^ -(step & 1);
        points[i * 3 + k] = (sum * 510 / 4095 - center[k]) / 255;
      }
    }
    var seen = 0;
    for (i = 0; i < indexCount; i++) {
      var index = seen - next();
      if (index === seen) { seen++; }
      indices[i] = index;
    }
    for (i = 0; i < indexCount; i += 3) {
      var a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
      var ux = points[b] - points[a], uy = points[b + 1] - points[a + 1], uz = points[b + 2] - points[a + 2];
      var wx = points[c] - points[a], wy = points[c + 1] - points[a + 1], wz = points[c + 2] - points[a + 2];
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      [a, b, c].forEach(function (v) { normals[v] += nx; normals[v + 1] += ny; normals[v + 2] += nz; });
    }
    return { points: points, normals: normals, indices: indices };
  }

  function setup(box) {
    var view = box.querySelector('.compare-view');
    var base = view.getAttribute('data-mesh');
    var toggle = box.querySelector('.compare-3d');
    var canvas = document.createElement('canvas');
    var gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) { return; }

    canvas.className = 'compare-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Both shapes in 3D. Use the arrow keys to turn them.');

    var program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(function (s) {
      var shader = gl.createShader(s[0]);
      gl.shaderSource(shader, s[1]);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.bindAttribLocation(program, 0, 'p');
    gl.bindAttribLocation(program, 1, 'n');
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(1, 1, 1, 1);
    var turnAt = gl.getUniformLocation(program, 'turn');
    var fitAt = gl.getUniformLocation(program, 'fit');

    var meshes = {};
    var left = null, right = null;
    var yaw = Math.PI, pitch = 0, waiting = false, on = false;

    function load(name) {
      if (!meshes[name]) {
        meshes[name] = fetch(base + name + '.bin').then(function (response) {
          if (!response.ok) { throw new Error(response.status); }
          return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        }).then(function (buffer) {
          var mesh = decode(buffer);
          var array = gl.createVertexArray();
          gl.bindVertexArray(array);
          [mesh.points, mesh.normals].forEach(function (data, slot) {
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(slot);
            gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
          });
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
          return { array: array, count: mesh.indices.length };
        });
        meshes[name].catch(function () { delete meshes[name]; });
      }
      return meshes[name];
    }

    function draw() {
      waiting = false;
      if (!on || !left || !right) { return; }
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(view.clientWidth * ratio), h = Math.round(view.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      gl.viewport(0, 0, w, h);
      gl.uniformMatrix3fv(turnAt, false, [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]);
      var fit = 0.92 * Math.min(1, w / h);
      gl.uniform2f(fitAt, fit * h / w, fit);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      var cut = Math.round(w * (parseFloat(view.style.getPropertyValue('--pos')) || 0) / 100);
      [[left, 0, cut], [right, cut, w - cut]].forEach(function (side) {
        gl.scissor(side[1], 0, side[2], h);
        gl.bindVertexArray(side[0].array);
        gl.drawElements(gl.TRIANGLES, side[0].count, gl.UNSIGNED_INT, 0);
      });
    }
    function redraw() {
      if (!waiting) { waiting = true; requestAnimationFrame(draw); }
    }
    function turn(x, y) {
      yaw += x;
      pitch = Math.max(-1.2, Math.min(1.2, pitch + y));
      redraw();
    }
    function chosen() {
      return ['left', 'right'].map(function (side) {
        return box.querySelector('[data-side="' + side + '"] [aria-pressed="true"]').getAttribute('data-file');
      });
    }
    function show() {
      var names = chosen();
      toggle.disabled = true;
      toggle.textContent = 'Loading…';
      return Promise.all(names.map(load)).then(function (pair) {
        toggle.disabled = false;
        toggle.textContent = 'Back to images';
        if (names.join() !== chosen().join()) { return show(); }
        left = pair[0];
        right = pair[1];
        on = true;
        view.classList.add('turning');
        redraw();
      }).catch(function () {
        hide();
        toggle.disabled = false;
        toggle.textContent = 'Could not load. Try again';
      });
    }
    function hide() {
      on = false;
      view.classList.remove('turning');
      toggle.textContent = 'Rotate in 3D';
    }

    toggle.hidden = false;
    toggle.addEventListener('click', function () { if (on) { hide(); } else { show(); } });
    box.querySelector('.picks').addEventListener('click', function (event) {
      if (on && event.target.closest('button')) { show(); }
    });

    var last = null;
    canvas.addEventListener('pointerdown', function (event) {
      // Near the divider, the slider takes the drag instead.
      if (view.classList.contains('sliding')) { return; }
      last = event;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', function (event) {
      if (!last) { return; }
      turn((event.clientX - last.clientX) * 0.01, (event.clientY - last.clientY) * 0.01);
      last = event;
    });
    ['pointerup', 'pointercancel'].forEach(function (type) {
      canvas.addEventListener(type, function () { last = null; });
    });
    canvas.addEventListener('keydown', function (event) {
      var step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[event.key];
      if (step) { event.preventDefault(); turn(step[0], step[1]); }
    });
    view.addEventListener('slide', redraw);
    window.addEventListener('resize', redraw);
    view.insertBefore(canvas, view.querySelector('.compare-bar'));
  }

  Array.prototype.forEach.call(document.querySelectorAll('.compare'), function (box) {
    if (box.querySelector('.compare-3d')) { setup(box); }
  });
})();
