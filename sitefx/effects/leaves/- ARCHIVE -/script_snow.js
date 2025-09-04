var sitefx_leaves = (() => {
  var sitefx_leaves_cvs;
  var sitefx_leaves_con;

  var sitefx_leaves_count = 30;
  var sitefx_leaves_leaves = [];
  var sitefx_leaves_frames;

  var sitefx_leaves_sizesmall = 5;
  var sitefx_leaves_sizelarge = 15;
  var sitefx_leaves_fallslow = 25;
  var sitefx_leaves_fallfast = 33;
  var sitefx_leaves_swayslow = 25;
  var sitefx_leaves_swayfast = 50;
  var sitefx_leaves_flipslow = 15;
  var sitefx_leaves_flipfast = 50;
  var sitefx_leaves_rotationslow=15;
  var sitefx_leaves_rotationfast=50;

let wind = {
  current: 0,
  force: 0.1,
  target: 0.1,
  min: 0.1,
  max: 0.2,
  easing: 0.005
}


  jQuery(document).ready(function(){

    /**
     * Initializes the fog effect if the current page matches the configured pages.
     * @function
     * @memberof sitefx_leaves
     */
      if(!sitefx_leaves_check_pages()){return;}

      sitefx_leaves_create();
      sitefx_leaves_options();
    });

    /**
     * Creates the fog overlay container in the DOM if it does not already exist.
     * @function
     * @memberof sitefx_leaves
     */
    function sitefx_leaves_create(){
      if(jQuery('#sitefx_leaves').length){return;}
      jQuery('body').append('<div id="sitefx_leaves"></div>');
      jQuery('#sitefx_leaves').append('<div class="sitefx_container"></div>');

      init();
      animate(); 
    }

    let target = '.wp-site-blocks';
    let container, scene, renderer, camera, controls;
    let geometry, material, points;

    // Add missing parameters object with defaults
    var parameters = {
      count: sitefx_leaves_count || 30,
      randomness: 1,
      randomnessPower: 2,
      sizeMin: sitefx_leaves_sizesmall || 5,
      sizeMax: sitefx_leaves_sizelarge || 15,
      opacityMin: 0.2,
      opacityMax: 1.0,
      gravity: sitefx_leaves_fallslow || 25
    }

    function init()
    {

      const main = document.querySelector(target);
          container = document.querySelector('#sitefx_leaves .sitefx_container');

      scene = new THREE.Scene();

      if (typeof points !== 'undefined' && points) {
        if (typeof geometry !== 'undefined' && geometry) geometry.dispose();
        if (typeof material !== 'undefined' && material) material.dispose();
        scene.remove(points);
      }

      /**
       * Geometry
       */
      geometry = new THREE.BufferGeometry()

      const positions = new Float32Array(parameters.count * 3)
      const scales = new Float32Array(parameters.count * 1)
      const randomness = new Float32Array(parameters.count * 3)
      const speeds = new Float32Array(parameters.count * 3)
      const rotations = new Float32Array(parameters.count * 3)
      const opacities = new Float32Array(parameters.count * 1)

      for(let i = 0; i < parameters.count; i++)
      {
        const i3 = i * 3

        // Position
        positions[i3  ] = (Math.random() - 0.5) * 12
        positions[i3 + 1] = (Math.random() - 0.5) * 12
        positions[i3 + 2] = (Math.random() - 0.5) * 12

        // Randomness
        const randomX = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : - 1) * parameters.randomness
        const randomY = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : - 1) * parameters.randomness
        const randomZ = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : - 1) * parameters.randomness

        // Random Positioning
        randomness[i3 + 0] = randomX
        randomness[i3 + 1] = randomY
        randomness[i3 + 2] = randomZ

        // Random Positioning
        opacities[i3 + 0] = Math.random() * (parameters.opacityMax - parameters.opacityMin) + parameters.opacityMin

        // Scale
        scales[i] = Math.random() * (parameters.sizeMax - parameters.sizeMin) + parameters.sizeMin

        // Speeds
        speeds[i3 + 0] =  1 + Math.random()
        speeds[i3 + 1] = Math.random() * (0.06 - 0.05) + 0.05
        speeds[i3 + 2] = Math.random() * (0.2 - 0.05) + 0.05

        // Rotations
        rotations[i3 + 0] = Math.random() * 2 * Math.PI
        rotations[i3 + 1] = Math.random() * 20
        rotations[i3 + 2] = Math.random() * 10
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
      geometry.setAttribute('aRandomness', new THREE.BufferAttribute(randomness, 3))
      geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 3))
      geometry.setAttribute('aRotation', new THREE.BufferAttribute(rotations, 3))
      geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1))

      
      /**
       * Textures
       */
      const textureLoader = new THREE.TextureLoader()
      const particleTexture = textureLoader.load('https://assets.codepen.io/122136/snowflake_1.png')  

      
      /**
       * Material
       */
      material = new THREE.ShaderMaterial({
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        vertexShader: `
          precision mediump float;

          attribute vec4 aPosition;
          attribute float aOpacity;
          attribute float aScale;
          attribute vec3 aRotation;
          attribute float aSize;
          attribute vec3 aSpeed;

          uniform float uTime;
          uniform float uSize;
          uniform float uGravity;
          uniform vec3 uSpeed;
          uniform vec3 uWorldSize;
          uniform mat4 uProjection;
          uniform float uWind;

          varying float vRotation;
          varying float vOpacity;

          void main() {

            vec4 modelPosition = modelMatrix * vec4(position, 1.5);

            vOpacity = aOpacity;

            vRotation = aRotation.x + uTime * aRotation.y;

            modelPosition.x = mod(modelPosition.x + uTime + uWind * aSpeed.x, uWorldSize.x * 2.0) - uWorldSize.x;

            modelPosition.y = mod(modelPosition.y - uTime * aSpeed.y * uGravity, uWorldSize.y * 2.0) - uWorldSize.y;

            modelPosition.x += (sin(uTime * aSpeed.z) * aRotation.z);
            modelPosition.z += cos(uTime * aSpeed.z) * aRotation.z;

            vec4 viewPosition = viewMatrix * modelPosition;
            vec4 projectedPosition = projectionMatrix * viewPosition;
            gl_Position = projectedPosition;

            gl_PointSize = uSize * aScale;
            gl_PointSize *= ( 1.0 / - viewPosition.z );
          }
        `,
        fragmentShader: `
          precision mediump float;
          varying float vOpacity;
          uniform sampler2D uTexture;

          varying float vRotation;

          void main() {

            vec2 rotated = vec2(
              cos(vRotation) * (gl_PointCoord.x - 0.5) + sin(vRotation) * (gl_PointCoord.y - 0.5) + 0.5,
              cos(vRotation) * (gl_PointCoord.y - 0.5) - sin(vRotation) * (gl_PointCoord.x - 0.5) + 0.5
            );

            vec4 snowflake = texture2D(uTexture, rotated);

            gl_FragColor = vec4(snowflake.rgb, snowflake.a * vOpacity);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 30 * (renderer ? renderer.getPixelRatio() : window.devicePixelRatio || 1) },
          uSpeed: { value: new THREE.Vector3(0.0000001, 0.02, Math.random()) },
          uGravity: { value: parameters.gravity },
          uWorldSize: { value: new THREE.Vector3(6, 6, 6) },
          uTexture: { value: particleTexture },
          uRotation: { value: new THREE.Vector3(1, 1, 1) },
          uWind:{ value: 0 },
        }
      })

      /**
       * Points
       */
      points = new THREE.Points(geometry, material)
      scene.add(points)


      /**
       * Camera
       */
      // Base camera
      camera = new THREE.PerspectiveCamera(50, sizes.width / sizes.height, 0.1, 100)
      camera.position.x = -0.25
      camera.position.y = 0
      camera.position.z = -2
      scene.add(camera)

      // Controls
      //controls = new THREE.OrbitControls(camera)
      //controls.enableDamping = true

      /**
       * Renderer
       */
      renderer = new THREE.WebGLRenderer({
        alpha: true,
      })
      renderer.setSize(sizes.width, sizes.height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

      scene.background = null;


      /**
       * Generate snow
       */
      //generateSnow()


    }

    /**
    * Add Vars to GUI
    */
   /*
    gui.add(parameters, 'count').min(100).max(20000).step(100).onFinishChange(generateSnow).name('Particle Count')
    gui.add(parameters, 'randomness').min(0).max(2).step(0.001).onFinishChange(generateSnow).name('Particle Randomness')
    gui.add(parameters, 'sizeMin').min(1).max(10).step(0.5).onFinishChange(generateSnow).name('Particle Min Size')
    gui.add(parameters, 'sizeMax').min(1).max(20).step(0.5).onFinishChange(generateSnow).name('Particle Max Size')
    gui.add(parameters, 'opacityMin').min(0.05).max(1).step(0.05).onFinishChange(generateSnow).name('Particle Opacity Min')
    gui.add(parameters, 'opacityMax').min(0.05).max(1).step(0.05).onFinishChange(generateSnow).name('Particle Opacity Max')
    gui.add(parameters, 'gravity').min(1).max(300).step(1).onFinishChange(generateSnow).name('World Gravity')
    */

    /**
     * Sizes
     */
    const sizes = {
      width: window.innerWidth,
      height: window.innerHeight
    }

    window.addEventListener('resize', () =>
    {
      // Update sizes
      sizes.width = window.innerWidth
      sizes.height = window.innerHeight

      // Update camera
      camera.aspect = sizes.width / sizes.height
      camera.updateProjectionMatrix()

      // Update renderer
      renderer.setSize(sizes.width, sizes.height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    })



    /**
     * Animate
     */
    const clock = new THREE.Clock()
    let previousTime = 0

    const animate = () =>
    {
      const elapsedTime = clock.getElapsedTime()
      const deltaTime = elapsedTime - previousTime
      previousTime = elapsedTime
      
      // Wind Calculation
      wind.force += ( wind.target - wind.force ) * wind.easing
      wind.current += wind.force * ( deltaTime * 0.2 )

      // Current Wind Uniform
      material.uniforms.uWind.value = wind.current

      if ( Math.random() > 0.995 ) {
        wind.target = ( wind.min + Math.random() * ( wind.max - wind.min ) ) * ( Math.random() > 0.5 ? -1 : 1 ) * 100
      }
      
      // Elapsed Time Uniform update
      material.uniforms.uTime.value = elapsedTime;

      // Update controls
      // controls.update();

      // Render
      renderer.render(scene, camera);

      container.appendChild(renderer.domElement);

      // Call tick again on the next frame
      window.requestAnimationFrame(animate)
    }
  
    /**
     * Applies fog effect options from global configuration to CSS variables.
     * Handles browser-specific fixes and mask settings.
     * @function
     * @memberof sitefx_leaves
     */
    function sitefx_leaves_options(){
      if(jQuery('#sitefx_leaves').length==0){return;}
      setTimeout(function(){

        let options=sitefx_leaves_opts;

        let opacity=parseFloat(options['fleaves_opacity'])*0.01;
        let blendmode=options['leaves_blendmode']; if(blendmode&&blendmode.indexOf(':')){ blendmode=blendmode.split(':')[0];}
        /* SAFARI FIX */
        if(blendmode=='soft-light'&&jQuery('body').attr('data-browser')=='safari'){
          blendmode='lighten'; opacity=Math.min(opacity * 0.1, 1);
        }
        document.documentElement.style.setProperty('--leaves_opacity', opacity);
        document.documentElement.style.setProperty('--leaves_blendmode', blendmode);

        sitefx_leaves_colorA = options['leaves_colora'] || '#ffffff';
        sitefx_leaves_colorB = options['leaves_colorb'] || '#ffffff';
        sitefx_leaves_light = options['leaves_light'] || 50;

        sitefx_leaves_count = options['leaves_count'] || 30;
        sitefx_leaves_sizesmall = options['leaves_sizesmall'] || 5;
        sitefx_leaves_sizelarge = options['leaves_sizelarge'] || 15;
        sitefx_leaves_fallslow = options['leaves_fallslow'] || 25;
        sitefx_leaves_fallfast = options['leaves_fallfast'] || 33;
        sitefx_leaves_swayslow = options['leaves_swayslow'] || 25;
        sitefx_leaves_swayfast = options['leaves_swayfast'] || 50;
        sitefx_leaves_flipslow = options['leaves_flipslow'] || 15;
        sitefx_leaves_flipfast = options['leaves_flipfast'] || 50;
        sitefx_leaves_rotationslow= options['leaves_count'] || 15;
        sitefx_leaves_rotationfast= options['leaves_rotationfast'] || 50;

        let maskid=options['leaves_mask_id'];
        let maskimage; let maskrepeat; let maskposition; let masksize;
        if(maskid){
          let maskobj=jQuery(maskid);
          if(maskobj.length){
            maskimage=maskobj.css('mask-image');
            maskrepeat=maskobj.css('mask-repeat');
            maskposition=maskobj.css('mask-position');
            masksize=maskobj.css('mask-size');
            document.documentElement.style.setProperty('--leaves_maskimage', maskimage);
            document.documentElement.style.setProperty('--leaves_maskrepeat', maskrepeat);
            document.documentElement.style.setProperty('--leaves_maskposition', maskposition);
            document.documentElement.style.setProperty('--leaves_masksize', masksize);
          }
        }

        let zindex=parseInt(options['leaves_zindex']);
        document.documentElement.style.setProperty('--leaves_zindex', zindex);

      },0);
    }

    

    /**
     * Checks if the current page matches any of the configured leaves effect pages.
     * @function
     * @memberof sitefx_leaves
     * @returns {boolean} True if the effect should be applied, false otherwise.
     */
    function sitefx_leaves_check_pages(){
      let pages = sitefx_leaves_opts['leaves_pages'].split(',');
      let found = false;
      pages.forEach(function(page, index){
        if(page=='*'||jQuery('body').hasClass(page)){found = true;}
      })
      return found;
    }

})();

