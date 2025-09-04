var sitefx_wisps = (() => {

  let target = 'body';
  let enabled = true;
  let listeners = [];
  let targetFPS = 60;
  let frameDuration = 1000 / targetFPS;

  var sitefx_wisps_count = 100;
  var sitefx_wisps_color = '#ffffff';
  var sitefx_wisps_opacity = 0.5;
  var sitefx_wisps_radius = 10;

  let lastFrameTime = performance.now();

  function sitefx_wisps_create() {
    if (jQuery('#sitefx_wisps').length) { return; }
    jQuery('body').append('<div id="sitefx_wisps"></div>');
    jQuery('#sitefx_wisps').append('<div class="sitefx_container"></div>');
    init();
  }

  let container, scene, renderer, camera, wisps, geometry, material;
  let positions = [], velocities = [];

  // Three-color wisps shader
  const wispsVertexShader = `
    varying float vRadius;
    void main() {
      vRadius = length(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size;
    }
  `;

  const wispsFragmentShader = `
    uniform vec3 colorA;
    uniform vec3 colorB;
    uniform vec3 colorC;
    uniform float opacity;
    uniform float falloff;
    varying float vRadius;
    void main() {
      float r = length(gl_PointCoord - vec2(0.5));
      // Blend colorA at center, colorB at middle, colorC at edge
      vec3 col;
      if (r < 0.5) {
        float t = r / 0.5;
        col = mix(colorA, colorB, t);
      } else {
        float t = (r - 0.5) / 0.5;
        col = mix(colorB, colorC, t);
      }
      float a = opacity * smoothstep(1.0, 0.0, r / falloff) * (1.0 - r);
      gl_FragColor = vec4(col, a);
      if (gl_FragColor.a < 0.01) discard;
    }
  `;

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
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

    // Use ShaderMaterial for three-color effect
    material = new THREE.ShaderMaterial({
      uniforms: {
        colorA: { value: new THREE.Color('#658a90') },
        colorB: { value: new THREE.Color('#658a90') },
        colorC: { value: new THREE.Color('#00ff00') },
        opacity: { value: 0.66 },
        falloff: { value: 0.25 }
      },
      vertexShader: wispsVertexShader,
      fragmentShader: wispsFragmentShader,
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

  let lastOptions = {};
  function sitefx_wisps_options() {
    let options = sitefx_options['wisps'] || {};
    enabled = options['enabled'] !== undefined ? options['enabled'] : true;
    if (jQuery('#sitefx_wisps').length == 0) { return; }
    let opacity = options['color_opacity'] !== undefined ? parseFloat(options['color_opacity']) * 0.01 : 0.66;
    let falloff = options['color_falloff'] !== undefined ? parseFloat(options['color_falloff']) * 0.01 : 0.25;
    let colorA = options['color_a'] || '#658a90';
    let colorB = options['color_b'] || '#658a90';
    let colorC = options['color_c'] || '#00ff00';
    let count = options['count'] !== undefined ? parseInt(options['count']) : sitefx_wisps_count;
    let radius = sitefx_wisps_radius;

    // Only rebuild geometry if count changes
    if (lastOptions.count !== undefined && lastOptions.count !== count) {
      if (wisps) scene.remove(wisps);
      geometry = new THREE.BufferGeometry();
      positions = [];
      velocities = [];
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
      }
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      wisps = new THREE.Points(geometry, material);
      scene.add(wisps);
      sitefx_wisps_count = count;
    }

    // Always update shader uniforms
    if (material) {
      material.uniforms.colorA.value = new THREE.Color(colorA);
      material.uniforms.colorB.value = new THREE.Color(colorB);
      material.uniforms.colorC.value = new THREE.Color(colorC);
      material.uniforms.opacity.value = opacity;
      material.uniforms.falloff.value = falloff;
    }

    lastOptions = { count };
  }

  function evolveWisps(delta) {
    if (!geometry) return;
    const pos = geometry.attributes.position.array;
    for (let i = 0; i < sitefx_wisps_count; i++) {
      pos[i*3] += velocities[i*3];
      pos[i*3+1] += velocities[i*3+1];
      pos[i*3+2] += velocities[i*3+2];
      // Bounce off edges
      if (pos[i*3] > window.innerWidth/2 || pos[i*3] < -window.innerWidth/2) velocities[i*3] *= -1;
      if (pos[i*3+1] > window.innerHeight/2 || pos[i*3+1] < -window.innerHeight/2) velocities[i*3+1] *= -1;
      if (pos[i*3+2] > 100 || pos[i*3+2] < -100) velocities[i*3+2] *= -1;
    }
    geometry.attributes.position.needsUpdate = true;
  }

  jQuery(document).ready(function() {
    sitefx_wisps_options();
    sitefx_wisps_create();
  });

  unload = function() {};
  return { unload: unload };

})();
