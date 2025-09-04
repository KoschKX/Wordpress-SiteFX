var sitefx_fog = (() => {

  let target = '.wp-site-blocks';
  let enabled = true;
  let options = () => {};
  let targetFPS = 60;
  let frameDuration = 1000 / targetFPS;

  var SWIRL_SPEED = 0;
  var COLORA = '#ffffff';
  var COLORB = '#ffffff';
  var LIGHT = 50;

  let bounds = 500;

  // For framerate limiting
    let lastFrameTime = performance.now();

  /**
   * Creates the fog overlay container in the DOM if it does not already exist.
   * @function
   * @memberof sitefx_fog
   */
  function create(){

    if(jQuery('#sitefx_fog').length){return;}

    jQuery('body').append('<div id="sitefx_fog"></div>');
    jQuery('#sitefx_fog').append('<div class="sitefx_container"></div>');

    init();
   
  }

  let container, scene, renderer, camera;
  let geometry, material, mesh;

  function init() {

      container = document.querySelector('#sitefx_fog .sitefx_container');

      clock = new THREE.Clock();

      renderer = new THREE.WebGLRenderer({ 
          antialias: window.devicePixelRatio <= 1,
          powerPreference: "high-performance",
          stencil: false,
          depth: false,
          alpha: true
      });
      renderer.setSize( window.innerWidth, window.innerHeight );

      container.appendChild(renderer.domElement);

      scene = new THREE.Scene();
  
      camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 1, 10000 );
      camera.position.z = 1000;
      scene.add( camera );
  
      geometry = new THREE.CubeGeometry( 200, 200, 200 );
      mesh = new THREE.Mesh( geometry );
      //scene.add( mesh );
      cubeSineDriver = 0;
    
      textGeo = new THREE.PlaneGeometry(300,300);

      light = new THREE.DirectionalLight(COLORB,0.5);
      light.position.set(-1,0,1);
      scene.add(light);
    
      const textureLoader = new THREE.TextureLoader();
      const smokeImgUrl = (window.sitefx_plugin_url ? window.sitefx_plugin_url : '') + '/effects/fog/assets/cloud.png';
      smokeTexture = textureLoader.load(smokeImgUrl, () => {
          animate();
      });
      smokeMaterial = new THREE.MeshLambertMaterial({color: COLORA, map: smokeTexture, transparent: true});
      smokeGeo = new THREE.PlaneGeometry(300,300);
      smokeParticles = [];

      for (p = 0; p < 150; p++) {
          var particle = new THREE.Mesh(smokeGeo,smokeMaterial);
          particle.position.set(Math.random()*500-250,Math.random()*500-250,Math.random()*1000-100);
          particle.rotation.z = Math.random() * 360;
          scene.add(particle);
          smokeParticles.push(particle);
      }

      site_fx_listener('fog', window ,'beforeunload', () => {
          if (renderer && renderer.domElement) {
              renderer.domElement.style.visibility = 'hidden';
          }
      });

  }
  
  let lastRenderTime = performance.now();
  function animate() {
    if (!checkEnabled('fog')) return;
    update();
    
    let now = performance.now();
    let elapsed = now - lastRenderTime;
    if (elapsed >= frameDuration) {
      let delta = elapsed / 1000; // seconds, use real elapsed time
      lastRenderTime = now;
      
      evolveSmoke(delta);

      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  }
  
  function evolveSmoke(delta) {
    var sp = smokeParticles.length;
    smokeMaterial.color.set(COLORA);
    light.color = new THREE.Color(COLORB);
    light.intensity = LIGHT * 0.05;
    while(sp--) {
      smokeParticles[sp].rotation.z += (delta * (0.2 + (SWIRL_SPEED*0.01)));
    }

    mesh.rotation.x += 0.3 * delta;
    mesh.rotation.y += 0.6 * delta;
    cubeSineDriver += 0.6 * delta;
    mesh.position.z = 100 + (Math.sin(cubeSineDriver) * 500);
  }

 
  /**
   * Applies fog effect options from global configuration to CSS variables.
   * Handles browser-specific fixes and mask settings.
   * @function
   * @memberof sitefx_fog
   */
  function update(){
    options=sitefx_options['fog'] || {};
    enabled = options['enabled'];

    if(jQuery('#sitefx_fog').length==0){return;}

      COLORA = options['colora'] || '#ffffff';
      COLORB = options['colorb'] || '#ffffff';
      LIGHT = options['light'] || 50;
      SWIRL_SPEED=parseFloat(options['swirl_speed'])||30;

      frameDuration = 1000 / options['framerate'] || 60;

      sitefx_standard_options('fog');

  }

  jQuery(document).ready(function() {
    //if(!sitefx_check_pages('fog')){return;}
    options();
    create();
   
  });

  unload = function() {
    
  }
  return { unload: unload };

})();

  