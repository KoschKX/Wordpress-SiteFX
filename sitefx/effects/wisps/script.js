  // Robust CSS selector validation (try/catch only once per selector, never in hot path)
  function isValidSelector(sel) {
    if (!sel || typeof sel !== 'string' || !sel.trim()) return false;
    try {
      document.createElement('div').querySelector(sel);
      return true;
    } catch (e) {
      return false;
    }
  }
var sitefx_wisps = (() => {

  let target = 'body';
  let enabled = true;
  let options = () => {};
  let targetFPS = 60;
  let frameDuration = 1000 / targetFPS;

  var COUNT = 100;
  var COLORA = '#ffffff';
  var COLORB = '#ffffff';
  var COLORC = '#ffffff';
  var GLOWA = '#ff0000';
  var GLOWB = '#ff0000';
  var GLOWC = '#ff0000';

  var GLOW_DURATION = 500;
  var STATIC_OPACITY = 1;
  var STATIC_FALLOFF = 1;
  var STATIC_SCALE = 0.3;
  var GLOW_OPACITY = 1;
  var GLOW_FALLOFF = 1;
  var GLOW_SCALE = 0.66;
  var GLOW_SCALE = 1.5;
  var BOUNDS = 500;
  var SELECTORS = [];

  let glowActive = false;
  let needsGlowCheck = false;

  function create() {
    if (jQuery('#sitefx_wisps').length) { return; }
    jQuery('body').append('<div id="sitefx_wisps"></div>');
    jQuery('#sitefx_wisps').append('<div class="sitefx_container"></div>');
    init();
  }

  let container, scene, renderer, camera;

  // Wisps particle class for Three.js
  function WispParticle() {
  // Centered initial placement
  this.x = (Math.random() - 0.5) * window.innerWidth;
  this.y = (Math.random() - 0.5) * window.innerHeight;
  this.z = (Math.random() - 0.5) * BOUNDS;
  // Velocity for firefly movement
  this.vx = (Math.random() - 0.5) * 0.5;
  this.vy = (Math.random() - 0.5) * 0.5;
  this.vz = (Math.random() - 0.5) * 0.5;
  // Direction for bounce logic
  this.dx = Math.random() < 0.5 ? 1 : -1;
  this.dy = Math.random() < 0.5 ? 1 : -1;
  this.dz = Math.random() < 0.5 ? 1 : -1;
  this.r = ((10 - 1) * Math.random()) + 1;
  this.ttl = 8000;
  this.rt = Math.random() * this.ttl;
  this.hl = this.ttl * (this.r / 10);
  this.phase = Math.random() * Math.PI * 2;
  }

  let wisps = [];

  let material; // Ensure material is globally defined

  function createWispShaderMaterial() {
    material = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color(COLORA) },
        uColorB: { value: new THREE.Color(COLORB) },
        uColorC: { value: new THREE.Color(COLORC) },
        uOpacity: { value: STATIC_OPACITY },
        uFalloff: { value: STATIC_FALLOFF }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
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
          float r = length(vUv - vec2(0.5));
          float circleEdge = 0.5;
          if (r > circleEdge) discard;
          float fall = clamp(uFalloff, 0.01, 0.5);
          float edgeFade = smoothstep(circleEdge - fall, circleEdge, r);
          float tA = smoothstep(0.0, circleEdge * 0.33, r);
          float tB = smoothstep(circleEdge * 0.33, circleEdge * 0.66, r);
          float tC = smoothstep(circleEdge * 0.66, circleEdge, r);
          vec3 color = uColorA * (1.0 - tA) + uColorB * (tA - tB) + uColorC * (tB - tC);
          float alpha = uOpacity * (1.0 - edgeFade);
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    return material;
  }

  function init() {
    container = document.querySelector('#sitefx_wisps .sitefx_container');
    renderer = new THREE.WebGLRenderer({ 
        antialias: window.devicePixelRatio <= 1,
        powerPreference: "high-performance",
        stencil: false,
        depth: false,
        alpha: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 1, BOUNDS * 2 + 400);
    camera.position.z = 400;
    scene.add(camera);

    wisps = [];
    // Create shared material for all wisps
    const sharedMaterial = createWispShaderMaterial();
    material = sharedMaterial;
    for (let i = 0; i < COUNT; i++) {
      const wisp = new WispParticle();
      const geometry = new THREE.PlaneGeometry(wisp.r * 4 * 0.5, wisp.r * 4 * 0.5);
      const mesh = new THREE.Mesh(geometry, sharedMaterial);
      mesh.position.set(wisp.x, wisp.y, wisp.z);
      wisp.mesh = mesh;
      wisps.push(wisp);
      scene.add(mesh);
    }

    site_fx_listener('wisps', window, 'beforeunload', () => {
      if (renderer && renderer.domElement) {
        renderer.domElement.style.visibility = 'hidden';
      }
    });

    sitefx_debounce(resetSelectors, 300)();

    animate();
  }

  let lastRenderTime = performance.now();
  function animate() {
    if (!checkEnabled('wisps')) return;
    update();

    let now = performance.now();
    let elapsed = now - lastRenderTime;
    let delta = elapsed / 1000;

    // Do NOT scale delta by framerate, use raw delta
    if (elapsed >= frameDuration) {
      lastRenderTime = now;
      evolveWisps(delta);
      renderer.render(scene, camera);
    }

    if(needsGlowCheck){
      requestAnimationFrame(glowCheckFrame);
    }
    requestAnimationFrame(animate);
  }

  function evolveWisps(delta) {
    targetScale = glowActive ? GLOW_SCALE : STATIC_SCALE;
    if (!window._wispsTransitioning) {
      currentScale = targetScale;
    }
    const camZ = camera.position.z;
    const winW = window.innerWidth;
    const winH = window.innerHeight;
    const halfWinW = winW / 2;
    const halfWinH = winH / 2;

    // halfWinW and halfWinH are already declared above
    const speed = parseFloat(options['speed']) * 0.05 || 8;
    const driftAmount = parseFloat(options['drift']) || 2.5;
    const damping = parseFloat(options['damping']) * 0.1 || 0.98;
    
    // Only update shared material uniforms once per frame
    if (!window._wispsTransitioning && material && material.uniforms) {
      if (glowActive) {
        if (material.uniforms.uColorA.value.getStyle() !== GLOWA) material.uniforms.uColorA.value.set(GLOWA);
        if (material.uniforms.uColorB.value.getStyle() !== GLOWB) material.uniforms.uColorB.value.set(GLOWB);
        if (material.uniforms.uColorC.value.getStyle() !== GLOWC) material.uniforms.uColorC.value.set(GLOWC);
      } else {
        if (material.uniforms.uColorA.value.getStyle() !== COLORA) material.uniforms.uColorA.value.set(COLORA);
        if (material.uniforms.uColorB.value.getStyle() !== COLORB) material.uniforms.uColorB.value.set(COLORB);
        if (material.uniforms.uColorC.value.getStyle() !== COLORC) material.uniforms.uColorC.value.set(COLORC);
      }
    }

    // Firefly physics: velocity-based wandering
    // halfWinW and halfWinH are already declared above
    for (let i = 0; i < wisps.length; i++) {
      const wisp = wisps[i];
      // Randomly perturb velocity (wandering)
      wisp.vx += (Math.random() - 0.5) * driftAmount * delta;
      wisp.vy += (Math.random() - 0.5) * driftAmount * delta;
      wisp.vz += (Math.random() - 0.5) * driftAmount * delta;
      // Limit velocity for smoothness
      const maxVel = speed * 0.2;
      wisp.vx = Math.max(-maxVel, Math.min(maxVel, wisp.vx));
      wisp.vy = Math.max(-maxVel, Math.min(maxVel, wisp.vy));
      wisp.vz = Math.max(-maxVel, Math.min(maxVel, wisp.vz));
      // Update position by velocity and direction
      wisp.x += wisp.vx * wisp.dx;
      wisp.y += wisp.vy * wisp.dy;
      wisp.z += wisp.vz * wisp.dz;
      // Damping for inertia
      wisp.vx *= damping;
      wisp.vy *= damping;
      wisp.vz *= damping;
      // Bounce off centered edges
      if (wisp.x > halfWinW) { wisp.x = halfWinW; wisp.dx *= -1; }
      if (wisp.x < -halfWinW)   { wisp.x = -halfWinW;   wisp.dx *= -1; }
      if (wisp.y > halfWinH) { wisp.y = halfWinH; wisp.dy *= -1; }
      if (wisp.y < -halfWinH)   { wisp.y = -halfWinH;   wisp.dy *= -1; }
      if (wisp.z > BOUNDS) { wisp.z = BOUNDS; wisp.dz *= -1; }
      if (wisp.z < -BOUNDS) { wisp.z = -BOUNDS; wisp.dz *= -1; }
      wisp.rt += 1.5 * delta * 60;
      // Reset if lifetime exceeded
      if (wisp.rt >= wisp.hl) {
        wisp.x = (Math.random() - 0.5) * winW;
        wisp.y = (Math.random() - 0.5) * winH;
        wisp.z = (Math.random() - 0.5) * BOUNDS;
        wisp.dx = Math.random() < 0.5 ? 1 : -1;
        wisp.dy = Math.random() < 0.5 ? 1 : -1;
        wisp.dz = Math.random() < 0.5 ? 1 : -1;
        wisp.rt = Math.random() * wisp.ttl;
      }
      wisp.mesh.position.set(wisp.x, wisp.y, wisp.z);
      // Efficient mesh scale calculation
      const dist = Math.abs(camZ - wisp.z);
      const meshSize = wisp.r * 4 * 0.5;
      let scaleFactor = 8 + (64 - 8) * (dist / BOUNDS);
      let finalScale = meshSize * currentScale * (scaleFactor / 64);
      wisp.mesh.scale.set(finalScale / meshSize, finalScale / meshSize, 1);
    }
  }

  function update() {
    options = sitefx_options['wisps'] || {};
    enabled = options['enabled'];

    frameDuration = 1000 / parseInt(options['framerate']);
    
    if (jQuery('#sitefx_wisps').length == 0) { return; }
    BOUNDS = parseFloat(options['bounds']) || BOUNDS;

    // Update number of wisps if count changes
    COUNT = parseInt(options['count']);
    if (wisps.length !== COUNT) {
      cleanUpWisps()
      addWisps();
    }

    STATIC_DURATION = parseInt(options['static_duration']);
    STATIC_OPACITY = parseFloat(options['static_opacity']) * 0.01;
    STATIC_FALLOFF = parseFloat(options['static_falloff']) * 0.005;
    STATIC_SCALE = parseFloat(options['static_scale']) * 0.01;

    GLOW_DURATION = parseInt(options['glow_duration']);
    GLOW_OPACITY = parseFloat(options['glow_opacity']) * 0.01;
    GLOW_FALLOFF = parseFloat(options['glow_falloff']) * 0.005;
    GLOW_SCALE = parseFloat(options['glow_scale']) * 0.01;

    COLORA = options['color_a'];
    COLORB = options['color_b'];
    COLORC = options['color_c'];
    GLOWA = options['glow_a'];
    GLOWB = options['glow_b'];
    GLOWC = options['glow_c'];
      
    if (!window._wispsTransitioning) {
      if (material && material.uniforms) {
        if (glowActive) {
          material.uniforms.uColorA.value.set(COLORA);
          material.uniforms.uColorB.value.set(COLORB);
          material.uniforms.uColorC.value.set(COLORC);
          material.uniforms.uOpacity.value = GLOW_OPACITY;
          material.uniforms.uFalloff.value = GLOW_FALLOFF;
        } else {
          material.uniforms.uColorA.value.set(COLORA);
          material.uniforms.uColorB.value.set(COLORB);
          material.uniforms.uColorC.value.set(COLORC);
          material.uniforms.uOpacity.value = STATIC_OPACITY;
          material.uniforms.uFalloff.value = STATIC_FALLOFF;
        }
      }
    }

    resetSelectors();

    sitefx_standard_options('wisps');
  }

  // Helper for color/size/falloff/opacity transition
  let _wispsTransitionFrame = null;
  function morph(targetA, targetB, targetC, targetFalloff, targetOpacity, targetScale, duration = 600, onComplete) {
    if (!material || !material.uniforms) return;
    window._wispsTransitioning = true;
    if (_wispsTransitionFrame) cancelAnimationFrame(_wispsTransitionFrame);
    const startA = material.uniforms.uColorA.value.clone();
    const startB = material.uniforms.uColorB.value.clone();
    const startC = material.uniforms.uColorC.value.clone();
    const endA = new THREE.Color(targetA);
    const endB = new THREE.Color(targetB);
    const endC = new THREE.Color(targetC);
    const startFalloff = material.uniforms.uFalloff.value;
    const endFalloff = targetFalloff !== undefined ? targetFalloff : startFalloff;
    const startOpacity = material.uniforms.uOpacity.value;
    const endOpacity = targetOpacity !== undefined ? targetOpacity : startOpacity;
    const startScale = currentScale;
    const endScale = targetScale !== undefined ? targetScale : startScale;
    const startTime = performance.now();
    // Do NOT scale duration by framerate, use raw duration
    function step(now) {
      const t = Math.min((now - startTime) / duration, 1);
      material.uniforms.uColorA.value.copy(startA).lerp(endA, t);
      material.uniforms.uColorB.value.copy(startB).lerp(endB, t);
      material.uniforms.uColorC.value.copy(startC).lerp(endC, t);
      material.uniforms.uFalloff.value = startFalloff + (endFalloff - startFalloff) * t;
      material.uniforms.uOpacity.value = startOpacity + (endOpacity - startOpacity) * t;
      currentScale = startScale + (endScale - startScale) * t;
      if (t < 1) {
        _wispsTransitionFrame = requestAnimationFrame(step);
      } else {
        window._wispsTransitioning = false;
        _wispsTransitionFrame = null;
        if (glowActive) {
          material.uniforms.uColorA.value.copy(endA);
          material.uniforms.uColorB.value.copy(endB);
          material.uniforms.uColorC.value.copy(endC);
          material.uniforms.uFalloff.value = endFalloff;
          currentScale = endScale;
        }
        if (!glowActive) {
          currentScale = endScale;
        }
        if (typeof onComplete === 'function') onComplete();
      }
    }
    _wispsTransitionFrame = requestAnimationFrame(step);
  }

  function addWisps() {
    while (wisps.length < COUNT) {
      const wisp = new WispParticle();
      const geometry = new THREE.PlaneGeometry(wisp.r * 4 * 0.5, wisp.r * 4 * 0.5);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(wisp.x, wisp.y, wisp.z);
      wisp.mesh = mesh;
      wisps.push(wisp);
      scene.add(mesh);
    }
  }

  function removeWisps(){
    while (wisps.length > 0) {
      const wisp = wisps.pop();
      if (wisp.mesh) {
        scene.remove(wisp.mesh);
        wisps[wisps.indexOf(wisp)] = null;
      }
    }
  }

  function cleanUpWisps(){
    while (wisps.length > COUNT) {
      const wisp = wisps.pop();
      if (wisp.mesh) {
        scene.remove(wisp.mesh);
      }
    }
  }

  function glow(isGlowing, fadeDuration = 800) {
      let colA = isGlowing ? GLOWA : COLORA;
      let colB = isGlowing ? GLOWB : COLORB;
      let colC = isGlowing ? GLOWC : COLORC;
      let falloff = isGlowing ? GLOW_FALLOFF : STATIC_FALLOFF;
      let scaleTarget = isGlowing ? GLOW_SCALE : STATIC_SCALE;
      let opacity = isGlowing ? GLOW_OPACITY : STATIC_OPACITY;
      glowActive = isGlowing;
      targetScale = scaleTarget;
      morph(colA, colB, colC, falloff, opacity, scaleTarget, fadeDuration, function(){ glowActive = isGlowing; });
  }

  function requestGlowCheck() { needsGlowCheck = true; }
  function checkGlowTargets() {
    if (!enabled || !SELECTORS.length) return;
    let found = false;
    for (let i = 0; i < SELECTORS.length; i++) {
      const sel = SELECTORS[i];
      const elements = document.querySelectorAll(sel);
      for (let j = 0; j < elements.length; j++) {
        const el = elements[j];
        if (el.matches(':hover') || el.matches(':focus')) { found = true; break; }
      }
      if (found) break;
    }
    if (found && !glowActive) { glow(true, GLOW_DURATION);} 
    else if (!found && glowActive) {  glow(false, GLOW_DURATION);}
  }

  function glowCheckFrame() {
    if (needsGlowCheck) {
      sitefx_debounce(checkGlowTargets, 100)();
      needsGlowCheck = false;
    }
    requestAnimationFrame(glowCheckFrame);
  }

  function resetSelectors(){
    // Reset and deduplicate selectors
    let parsedSelectors = [];
    if (options['glow_target']) {
      parsedSelectors = parsedSelectors.concat(sitefx_parse_selectors(options['glow_target']));
    }
    if (options['glow_target_mobile']) {
      parsedSelectors = parsedSelectors.concat(sitefx_parse_selectors(options['glow_target_mobile']));
    }
    // Deduplicate and keep only valid selectors
    SELECTORS = Array.from(new Set(parsedSelectors)).filter(isValidSelector);
  }

  jQuery(document).ready(function() {
    update();
    create();

    site_fx_listener('wisps',window,'resize', () => {
      jQuery(container).fadeOut();
      fitCanvas('wisps', renderer, camera, function(){
        removeWisps();
        addWisps();
        jQuery(container).fadeIn();
      });
    });
 
    // Admin section glow transition on mouse click
    if (jQuery('body').hasClass('wp-admin')) {
      site_fx_listener('wisps',document,'mousedown', () => {
        if (!glowActive) { glow(true, GLOW_DURATION); }
      });
      site_fx_listener('wisps',document,'mouseup', () => {
        if (glowActive) { glow(false, GLOW_DURATION); }
      });
    }

    needsGlowCheck = false;
    
    site_fx_listener('wisps',document,'mousemove', requestGlowCheck);
    site_fx_listener('wisps',document,'touchstart', requestGlowCheck);
    site_fx_listener('wisps',document,'touchmove', requestGlowCheck);

    requestAnimationFrame(glowCheckFrame);

    // Admin section glow transition on mouse click
    if (jQuery('body').hasClass('wp-admin')) {
      jQuery(document).on('mousedown', function() {
        if (!glowActive) glow(true, GLOW_DURATION);
      });
      jQuery(document).on('mouseup', function() {
        if (glowActive) glow(false, GLOW_DURATION);
      });
    }
  });

  unload = function() {};
  return { unload: unload };

  
})();

