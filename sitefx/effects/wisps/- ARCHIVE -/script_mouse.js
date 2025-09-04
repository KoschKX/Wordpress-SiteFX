var sitefx_wisps = (() => {

  let target = 'body';
  let enabled = true;
  let listeners = [];
  let targetFPS = 60;
  let frameDuration = 1000 / targetFPS;

  var sitefx_wisps_count = 100;
  var sitefx_wisps_colorA = '#ffffff';
  var sitefx_wisps_colorB = '#ffffff';
  var sitefx_wisps_colorC = '#ffffff';
  var sitefx_wisps_opacity = 0.5;
  var sitefx_wisps_radius = 10;
  var sitefx_wisps_size = 1;

  let bounds = 500;

  let lastOptions = {};

  let lastFrameTime = performance.now();

  function sitefx_wisps_create() {
    if (jQuery('#sitefx_wisps').length) { return; }
    jQuery('body').append('<div id="sitefx_wisps"></div>');
    jQuery('#sitefx_wisps').append('<div class="sitefx_container"></div>');
    init();
  }

  let container, scene, renderer, camera, wisps, geometry, material;
  let positions = [], velocities = [];
  let wispBaseZ = [];
  let wispPhase = [];

  function createWispTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }

  function init() {

    container = document.querySelector('#sitefx_wisps .sitefx_container');
    renderer = new THREE.WebGLRenderer({ alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 1, 1000);
    camera.position.z = 400;
    scene.add(camera);

    geometry = new THREE.BufferGeometry();
    positions = [];
    velocities = [];
    wispBaseZ = [];
    wispPhase = [];
    for (let i = 0; i < sitefx_wisps_count; i++) {
      positions.push(
        (Math.random() - 0.5) * window.innerWidth,
        (Math.random() - 0.5) * window.innerHeight,
        (Math.random() - 0.5) * 200
      );
      velocities.push(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 0.5
      );
      wispBaseZ[i] = positions[i*3+2];
      wispPhase[i] = Math.random() * Math.PI * 2;
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const colorChoices = [sitefx_wisps_colorA, sitefx_wisps_colorB, sitefx_wisps_colorC];
    material = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color(colorChoices[0]) },
        uColorB: { value: new THREE.Color(colorChoices[1]) },
        uColorC: { value: new THREE.Color(colorChoices[2]) },
        uOpacity: { value: 0.66 },
        uFalloff: { value: 0.25 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          // Calculate size based on distance to camera
          float camDist = - (modelViewMatrix * vec4(position, 1.0)).z;
          float size = 32.0 * (400.0 / camDist); // 400 is camera z
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(size, 2.0, 128.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform float uOpacity;
        uniform float uFalloff;
        varying vec2 vUv;
        void main() {
          float r = length(gl_PointCoord - vec2(0.5));
          vec3 color;
          if (r < 0.5) {
            float t = r / 0.5;
            color = mix(uColorA, uColorB, t);
          } else {
            float t = (r - 0.5) / 0.5;
            color = mix(uColorB, uColorC, t);
          }
          float alpha = uOpacity * smoothstep(1.0, 0.0, r / uFalloff) * (1.0 - r);
          gl_FragColor = vec4(color, alpha);
          if (gl_FragColor.a < 0.01) discard;
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    wisps = new THREE.Points(geometry, material);
    scene.add(wisps);

    site_fx_listener('wisps', window, 'beforeunload', () => {
      if (renderer && renderer.domElement) {
        renderer.domElement.style.visibility = 'hidden';
      }
    });

    animate();
  }

  let lastRenderTime = performance.now();
  function animate() {
    sitefx_wisps_options();
    if (!enabled && !document.getElementById('sitefx_wisps')) { return; }
    let now = performance.now();
    let elapsed = now - lastRenderTime;
    if (elapsed >= frameDuration) {
      let delta = elapsed / 1000;
      lastRenderTime = now;
      evolveWisps(delta);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  }

  function evolveWisps(delta) {
    const pos = geometry.attributes.position.array;
    const time = performance.now() * 0.001;
    // Calculate max travel distance for X/Y/Z
    const maxX = window.innerWidth / 2;
    const maxY = window.innerHeight / 2;
    const maxZ = 500; // Already used for Z bounce
    const amplitude = Math.min(maxX, maxY, maxZ) * 0.02; // 2% of smallest axis
    for (let i = 0; i < sitefx_wisps_count; i++) {
      pos[i*3] += velocities[i*3];
      pos[i*3+1] += velocities[i*3+1];
      // Oscillate Z position around baseZ with amplitude matching other axes
      pos[i*3+2] = wispBaseZ[i] + amplitude * Math.sin(time + wispPhase[i]);
      pos[i*3+2] += velocities[i*3+2];
      // Bounce off edges
      if (pos[i*3] > maxX || pos[i*3] < -maxX) velocities[i*3] *= -1;
      if (pos[i*3+1] > maxY || pos[i*3+1] < -maxY) velocities[i*3+1] *= -1;
      if (pos[i*3+2] > maxZ || pos[i*3+2] < -maxZ) velocities[i*3+2] *= -1;
      // Animate wisp size (scale) with a sine wave
      if (geometry.attributes.size) {
        geometry.attributes.size.array[i] = sitefx_wisps_size * (0.7 + 0.6 * Math.abs(Math.sin(time * 0.8 + wispPhase[i])));
      }
    }
    if (geometry.attributes.size) geometry.attributes.size.needsUpdate = true;
    geometry.attributes.position.needsUpdate = true;
  }

  function sitefx_wisps_options() {
    let options = sitefx_options['wisps'] || {};
    enabled = options['enabled'] !== undefined ? options['enabled'] : true;
    if (jQuery('#sitefx_wisps').length == 0) { return; }
    let opacity = options['color_opacity'] !== undefined ? parseFloat(options['color_opacity']) * 0.01 : 0.66;
    let count = options['count'] !== undefined ? parseInt(options['count']) : sitefx_wisps_count;
    let radius = sitefx_wisps_radius;
    let maxFalloff = 0.5;
    let falloff = Math.min(
      options['color_falloff'] !== undefined ? parseFloat(options['color_falloff']) * 0.005 : 0.25,
      maxFalloff
    );
    // Only rebuild geometry if count changes
    if (lastOptions.count !== undefined && lastOptions.count !== count) {
      if (wisps) scene.remove(wisps);
      geometry = new THREE.BufferGeometry();
      positions = [];
      velocities = [];
      wispBaseZ = [];
      wispPhase = [];
      for (let i = 0; i < count; i++) {
        positions.push(
          (Math.random() - 0.5) * window.innerWidth,
          (Math.random() - 0.5) * window.innerHeight,
          (Math.random() - 0.5) * 200
        );
        velocities.push(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 0.5
        );
        wispBaseZ[i] = positions[i*3+2];
        wispPhase[i] = Math.random() * Math.PI * 2;
      }
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      wisps = new THREE.Points(geometry, material);
      scene.add(wisps);
      sitefx_wisps_count = count;
    }
    // Only update uniforms if not transitioning and not in glow mode
    if (material && !window._wispsTransitioning && !glowActive) {
      material.uniforms.uColorA.value.set(sitefx_wisps_colorA);
      material.uniforms.uColorB.value.set(sitefx_wisps_colorB);
      material.uniforms.uColorC.value.set(sitefx_wisps_colorC);
      material.uniforms.uOpacity.value = opacity;
      material.uniforms.uFalloff.value = falloff;
    } else {
      sitefx_wisps_colorA = options['color_a'] || '#658a90';
      sitefx_wisps_colorB = options['color_b'] || '#658a90';
      sitefx_wisps_colorC = options['color_c'] || '#00ff00';
    }
    lastOptions = { count };
  }

  // Helper for color transition
  let glowActive = false;
  let _wispsTransitionFrame = null;
  function morph(targetA, targetB, targetC, duration = 600, targetFalloff, onComplete) {
    if (!material || !material.uniforms) return;
    window._wispsTransitioning = true;
    // Cancel any previous transition
    if (_wispsTransitionFrame) cancelAnimationFrame(_wispsTransitionFrame);
    const startA = material.uniforms.uColorA.value.clone();
    const startB = material.uniforms.uColorB.value.clone();
    const startC = material.uniforms.uColorC.value.clone();
    const endA = new THREE.Color(targetA);
    const endB = new THREE.Color(targetB);
    const endC = new THREE.Color(targetC);
    const startFalloff = material.uniforms.uFalloff.value;
    const endFalloff = targetFalloff !== undefined ? targetFalloff : startFalloff;
    const startTime = performance.now();
    function step(now) {
      const t = Math.min((now - startTime) / duration, 1);
      material.uniforms.uColorA.value.copy(startA).lerp(endA, t);
      material.uniforms.uColorB.value.copy(startB).lerp(endB, t);
      material.uniforms.uColorC.value.copy(startC).lerp(endC, t);
      material.uniforms.uFalloff.value = startFalloff + (endFalloff - startFalloff) * t;
      if (t < 1) {
        _wispsTransitionFrame = requestAnimationFrame(step);
      } else {
        window._wispsTransitioning = false;
        _wispsTransitionFrame = null;
        if (typeof onComplete === 'function') onComplete();
      }
    }
    _wispsTransitionFrame = requestAnimationFrame(step);
  }

  function glow(isGlowing, fadeDuration = 800) {
      let options = sitefx_options['wisps'] || {};
      let colA, colB, colC, falloff;
      if(isGlowing){
        colA = options['glow_a'] || '#ff0000';
        colB = options['glow_b'] || '#ff0000';
        colC = options['glow_c'] || '#ff0000';
        falloff = Math.min(options['glow_falloff'] !== undefined ? parseFloat(options['glow_falloff']) * 0.005 : 0.25, 0.5);
        glowActive = true;
        morph(colA, colB, colC, fadeDuration, falloff, function(){ glowActive = true; });
      }else{
        colA = options['color_a'] || '#658a90';
        colB = options['color_b'] || '#658a90';
        colC = options['color_c'] || '#00ff00';
        falloff = Math.min(options['color_falloff'] !== undefined ? parseFloat(options['color_falloff']) * 0.005 : 0.25, 0.5);
        glowActive = false;
        morph(colA, colB, colC, fadeDuration, falloff, function(){ glowActive = false; });
      }
  }

  jQuery(document).ready(function() {
    sitefx_wisps_options();
    sitefx_wisps_create();
    // Admin section glow transition on mouse click
    if (jQuery('body').hasClass('wp-admin')) {
      jQuery(document).on('mousedown', function() {
        if (!glowActive) glow(true);
      });
      jQuery(document).on('mouseup', function() {
        if (glowActive) glow(false);
      });
    }
  });

  unload = function() {};
  return { unload: unload };

})();
