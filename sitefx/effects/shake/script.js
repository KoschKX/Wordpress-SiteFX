function animate() {
  if (!checkEnabled('shake')) return;

  // Update current texture from canvas
  texture.needsUpdate = true;
  material.uniforms.tCurrent.value = texture;

  // Animate horizontal shake only if active
  let shakeOffset = 0;
  if (shakeActive) {
    const now = performance.now();
    if (shakeStartTime === null) shakeStartTime = now;
    const elapsed = now - shakeStartTime;
    const progress = Math.min(elapsed / shakeDuration, 1.0);
    // Sine wave: 0 to pi for one back and forth
    shakeOffset = Math.sin(progress * Math.PI) * shakeAmplitude;
    window._sitefx_shake_blurMesh.position.x = shakeOffset;
    // Fade out at end
    if (progress >= 1.0) {
      shakeActive = false;
      shakeStartTime = null;
    }
    // Fade out as it reaches the end
    const fade = 1.0 - progress;
    window._sitefx_shake_blurMesh.material.uniforms.fadeOpacity.value = fade;
  } else {
    window._sitefx_shake_blurMesh.position.x = 0;
    window._sitefx_shake_blurMesh.material.uniforms.fadeOpacity.value = 0.0;
  }

  // Render blur scene to screen
  renderer.render(window._sitefx_shake_blurScene, camera);

  requestAnimationFrame(animate);
}
var shakeStartTime = null;
var shakeDuration = 500; // ms for one back and forth;
var shakeActive = false;
var shakeAmplitude = 64; // px, controls shake distance

jQuery(document).ready(function(){

const target = '.wp-site-blocks';
let container;
let scene, camera, renderer;
let fxcanvas, texture, material;

/**
 * Initializes the shake effect if the current page matches the configured pages.
 * @function
 * @memberof sitefx_shake
 */
  //if(!sitefx_shake_check_pages()){return;}

  sitefx_shake_create();
  sitefx_shake_options();
});

/**
 * Creates the shake overlay container in the DOM if it does not already exist.
 * @function
 * @memberof sitefx_shake
 */
function sitefx_shake_create(){
  if(jQuery('#sitefx_shake').length){return;}
  jQuery('body').append('<div id="sitefx_shake"></div>');
  jQuery('#sitefx_shake').append('<div class="sitefx_container"></div>');
  init();
}

/**
 * Applies shake effect options from global configuration to CSS variables.
 * Handles browser-specific fixes and mask settings.
 * @function
 * @memberof sitefx_shake
 */
function sitefx_shake_options(){
  if(jQuery('#sitefx_shake').length==0){return;}
    setTimeout(function(){
    let options=sitefx_options['shake'] || {};

    sitefx_standard_options('shake');

  },0);
}

/**
 * Checks if the current page matches any of the configured shake effect pages.
 * @function
 * @memberof sitefx_shake
 * @returns {boolean} True if the effect should be applied, false otherwise.
 */
function sitefx_shake_check_pages(){
  let pages = sitefx_shake_opts['shake_pages'].split(',');
  let found = false;
  pages.forEach(function(page, index){
    if(page=='*'||jQuery('body').hasClass(page)){found = true;}
  })
  return found;
}

function init(){
  setInterval(site_fx_shake_image, 3000);

  container = document.querySelector('#sitefx_shake .sitefx_container');

  renderer = new THREE.WebGLRenderer({ alpha: true });
  let width = container.offsetWidth;
  let height = container.offsetHeight;
  renderer.setSize(width, height);

  camera = new THREE.OrthographicCamera(
    width / -2, width / 2,
    height / 2, height / -2,
    0.1, 1000
  );
  camera.position.z = 1;

  texture = blankTexture();
  material = new THREE.ShaderMaterial({
    uniforms: {
      tCurrent: { value: texture },
      blurSize: { value: 16.0 / 512.0 },
      fadeOpacity: { value: 1.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tCurrent;
      uniform float blurSize;
      uniform float fadeOpacity;
      varying vec2 vUv;
      void main() {
        float weightsH[9];
        weightsH[0] = 0.03;
        weightsH[1] = 0.06;
        weightsH[2] = 0.09;
        weightsH[3] = 0.12;
        weightsH[4] = 0.16;
        weightsH[5] = 0.12;
        weightsH[6] = 0.09;
        weightsH[7] = 0.06;
        weightsH[8] = 0.03;
        vec4 colorH = vec4(0.0);
        for (int i = -4; i <= 4; i++) {
          colorH += texture2D(tCurrent, vUv + vec2(float(i) * blurSize, 0.0)) * weightsH[i+4];
        }
        float weightsV[3];
        weightsV[0] = 0.15;
        weightsV[1] = 0.7;
        weightsV[2] = 0.15;
        vec4 colorV = vec4(0.0);
        for (int i = -1; i <= 1; i++) {
          colorV += texture2D(tCurrent, vUv + vec2(0.0, float(i) * blurSize * 0.5)) * weightsV[i+1];
        }
        gl_FragColor = (colorH * 0.8 + colorV * 0.2);
        gl_FragColor.a *= fadeOpacity;
        //gl_FragColor = texture2D(tCurrent, vUv);
      }
    `,
    transparent: true
  });

  // Fullscreen quad for blur scene
  let blurGeometry = new THREE.PlaneGeometry(width, height);
  let blurMesh = new THREE.Mesh(blurGeometry, material);

  // Main scene just holds the blur mesh
  const blurScene = new THREE.Scene();
  blurScene.add(blurMesh);

  container.appendChild(renderer.domElement);

  // Store globally for animate()
  window._sitefx_shake_blurScene = blurScene;
  window._sitefx_shake_blurMesh = blurMesh;

    // Responsive resize handler
    site_fx_listener('shake',window ,'resize', function(){
      let width = container.offsetWidth;
      let height = container.offsetHeight;
      renderer.setSize(width, height);
      camera.left = width / -2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = height / -2;
      camera.updateProjectionMatrix();
      // Replace geometry for blur mesh
      const newGeometry = new THREE.PlaneGeometry(width, height);
      blurMesh.geometry.dispose();
      blurMesh.geometry = newGeometry;
      // Always scale mesh to fill container
      blurMesh.scale.set(1, 1, 1);
    });

    // Always scale mesh to fill viewport on init
    blurMesh.scale.set(1, 1, 1);

    animate();

}

function blankTexture(){
  const blankCanvas = document.createElement('canvas');
  blankCanvas.width = 512; // or your desired size
  blankCanvas.height = 512;
  // Use willReadFrequently: true for performance
  const ctx = blankCanvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, blankCanvas.width, blankCanvas.height); 
  return new THREE.CanvasTexture(blankCanvas);
}

function site_fx_shake_image(){
  var options = sitefx_options['shake'] || {};
  var imageUrl = options['image'];
  if (imageUrl) {
    var img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = function() {
      texture = new THREE.Texture(img);
      texture.needsUpdate = true;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      material.uniforms.tCurrent.value = texture;
      material.uniforms.blurSize.value = 16.0 / img.width;
      shakeActive = true;
      shakeStartTime = null;
      material.uniforms.fadeOpacity.value = 1.0;
      material.needsUpdate = true;
    };
    img.src = imageUrl;
  }
}

function site_fx_shake_capture(){
  html2canvas(document.querySelector("body")).then(canvas => {
    jQuery('#sitefx_shake .capture').remove();
    canvas.classList.add('capture');
    jQuery('#sitefx_shake').append(canvas);
    fxcanvas = document.querySelector('#sitefx_shake .capture');

    texture = new THREE.CanvasTexture(fxcanvas);
    texture.needsUpdate = true;
    material.uniforms.tCurrent.value = texture;
    // Dynamically set blurSize based on texture width
    material.uniforms.blurSize.value = 16.0 / fxcanvas.width;
    // Start shake animation
    shakeActive = true;
    shakeStartTime = null;
    material.uniforms.fadeOpacity.value = 1.0;
    material.needsUpdate = true;
  });
}