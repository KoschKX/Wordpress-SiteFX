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

const sitefx_leaves_leafimage = new Image();

const sitefx_leaves_image = window.sitefx_plugin_url+'/img/leaf.png';

jQuery(document).ready(function() {
  if(!sitefx_leaves_check_pages()){return;}
  sitefx_leaves_create();
  sitefx_leaves_options();
});

jQuery(window).on('resize', function() {
   sitefx_leaves_fit_canvas();
   //sitefx_leaves_get_values();
});

/**
 * @typedef {Object} SiteFXLeavesOptions
 * @property {number} leaves_opacity
 * @property {string} leaves_blendmode
 * @property {string} leaves_mask_id
 * @property {number} leaves_zindex
 * @property {number} leaves_count
 * @property {number} leaves_update_interval
 * @property {number} leaves_glow_duration
 * @property {number} leaves_size_small
 * @property {number} leaves_size_large
 * @property {number} leaves_fall_slow
 * @property {number} leaves_fall_fast
 * @property {number} leaves_flip_slow
 * @property {number} leaves_flip_fast
 * @property {number} leaves_sway_slow
 * @property {number} leaves_sway_fast
 * @property {number} leaves_rotation_slow
 * @property {number} leaves_rotation_fast
 * @property {string} leaves_image
 */

/**
 * Create the leaves effect container and canvas.
 */
function sitefx_leaves_create() {
  if (jQuery('#sitefx_leaves').length) return;
  jQuery('body').append('<div id="sitefx_leaves"></div>');
  jQuery('#sitefx_leaves').append('<div class="sitefx_container"><canvas /></div>');
  sitefx_leaves_cvs = jQuery('#sitefx_leaves canvas')[0];
  sitefx_leaves_con = sitefx_leaves_cvs.getContext('2d');
}

/**
 * Check if the current page matches the effect's page settings.
 * @returns {boolean}
 */
function sitefx_leaves_check_pages() {
  let pages = sitefx_leaves_opts['leaves_pages'].split(',');
  let found = false;
  pages.forEach(function(page) {
    if (page === '*' || jQuery('body').hasClass(page)) found = true;
  });
  return found;
}

/**
 * Apply all effect options and update DOM/CSS variables.
 */
function sitefx_leaves_options() {
  if (jQuery('#sitefx_leaves').length === 0) return;
  setTimeout(function() {
    /** @type {SiteFXLeavesOptions} */
    let options = window.sitefx_leaves_opts || {};

    /**
     * Helper to safely parse and fallback to default
     * @param {string} key
     * @param {number} fallback
     * @param {number} [scale]
     * @returns {number}
     */
    function getOpt(key, fallback, scale) {
      let val = options[key];
      if (val === undefined || val === null || val === '' || isNaN(val)) return fallback;
      return scale ? parseFloat(val) * scale : parseFloat(val);
    }

    // Visual options
    let opacity = getOpt('leaves_opacity', 100, 0.01);
    let blendmode = options['leaves_blendmode'] || 'normal';
    if (blendmode && blendmode.indexOf(':')) blendmode = blendmode.split(':')[0];
    if (blendmode === 'soft-light' && jQuery('body').attr('data-browser') === 'safari') {
      blendmode = 'lighten'; opacity = Math.min(opacity * 0.1, 1);
    }
    document.documentElement.style.setProperty('--leaves_opacity', opacity);
    document.documentElement.style.setProperty('--leaves_blendmode', blendmode);

    // Mask options
    let maskid = options['leaves_mask_id'];
    if (maskid) {
      let maskobj = jQuery(maskid);
      if (maskobj.length) {
        document.documentElement.style.setProperty('--leaves_maskimage', maskobj.css('mask-image'));
        document.documentElement.style.setProperty('--leaves_maskrepeat', maskobj.css('mask-repeat'));
        document.documentElement.style.setProperty('--leaves_maskposition', maskobj.css('mask-position'));
        document.documentElement.style.setProperty('--leaves_masksize', maskobj.css('mask-size'));
      }
    }

    // Z-index
    let zindex = getOpt('leaves_zindex', 10);
    document.documentElement.style.setProperty('--leaves_zindex', zindex);

    // Animation and effect options
    let count = getOpt('leaves_count', 30);
    let interval = getOpt('leaves_update_interval', 0);
    let duration = getOpt('leaves_glow_duration', 0);
    let sizesmall = getOpt('leaves_size_small', 5);
    let sizelarge = getOpt('leaves_size_large', 15);
    let fallslow = getOpt('leaves_fall_slow', 25, 0.1);
    let fallfast = getOpt('leaves_fall_fast', 33, 0.1);
    let flipslow = getOpt('leaves_flip_slow', 15, 0.1);
    let flipfast = getOpt('leaves_flip_fast', 50, 0.1);
    let swayslow = getOpt('leaves_sway_slow', 25, 0.1);
    let swayfast = getOpt('leaves_sway_fast', 50, 0.1);
    let rotationslow = getOpt('leaves_rotation_slow', 15, 0.1);
    let rotationfast = getOpt('leaves_rotation_fast', 50, 0.1);

    // Set data attributes for other functions
    jQuery('#sitefx_leaves').attr('data-count', count);
    jQuery('#sitefx_leaves').attr('data-interval', interval);
    jQuery('#sitefx_leaves').attr('data-duration', duration);
    jQuery('#sitefx_leaves').attr('data-sizesmall', sizesmall);
    jQuery('#sitefx_leaves').attr('data-sizelarge', sizelarge);
    jQuery('#sitefx_leaves').attr('data-fallslow', fallslow);
    jQuery('#sitefx_leaves').attr('data-fallfast', fallfast);
    jQuery('#sitefx_leaves').attr('data-flipslow', flipslow);
    jQuery('#sitefx_leaves').attr('data-flipfast', flipfast);
    jQuery('#sitefx_leaves').attr('data-swayslow', swayslow);
    jQuery('#sitefx_leaves').attr('data-swayfast', swayfast);
    jQuery('#sitefx_leaves').attr('data-rotationslow', rotationslow);
    jQuery('#sitefx_leaves').attr('data-rotationfast', rotationfast);

    // Perspective and image
    jQuery('#sitefx_leaves .sitefx_container').attr('perspective', 600);
    let limg = options['leaves_image'] || jQuery('#sitefx_leaves').attr('data-image');
    if (limg && limg !== '') {
      window.sitefx_leaves_image = limg;
    }
    sitefx_leaves_leafimage.src = window.sitefx_leaves_image || './img/leaf.png';

    // Start effect
    sitefx_leaves_fit_canvas();
    sitefx_leaves_get_values();
    sitefx_leaves_add_leaves();
  },0);
}

/**
 * Update effect values from DOM attributes.
 */
function sitefx_leaves_get_values(){
    let gdur = jQuery('#sitefx_leaves').attr('data-duration');
    if(!isNaN(gdur)){
      sitefx_wisps_glow_duration = parseInt(gdur);
    }

    let lcnt = jQuery('#sitefx_leaves').attr('data-count');
    if(!isNaN(lcnt)){
      sitefx_leaves_count=lcnt;
    }

    let lint = jQuery('#sitefx_leaves').attr('data-interval');
    if(!isNaN(lint)){
      sitefx_leaves_intv = lint;
    }

    let lsizes = parseFloat(jQuery('#sitefx_leaves').attr('data-sizesmall'));
    if(!isNaN(lsizes)){
      sitefx_leaves_sizesmall = lsizes;
    }
    let lsizel = parseFloat(jQuery('#sitefx_leaves').attr('data-sizelarge'));
    if(!isNaN(lsizel)){
      sitefx_leaves_sizelarge = lsizel;
    }
    
    let lfalls = parseFloat(jQuery('#sitefx_leaves').attr('data-fallslow'));
    if(!isNaN(lfalls)){
      sitefx_leaves_fallslow = lfalls
    }

    let lfallf = parseFloat(jQuery('#sitefx_leaves').attr('data-fallfast'));
    if(!isNaN(lfallf)){
      sitefx_leaves_fallfast = lfallf
    }

    let lflips = parseFloat(jQuery('#sitefx_leaves').attr('data-flipslow'));
    if(!isNaN(lflips)){
      sitefx_leaves_flipslow = lflips
    }
    let lflipf = parseFloat(jQuery('#sitefx_leaves').attr('data-flipfast'));
    if(!isNaN(lflipf)){
      sitefx_leaves_flipfast = lflipf
    }
    let lsways = parseFloat(jQuery('#sitefx_leaves').attr('data-swayslow'));
    if(!isNaN(lsways)){
      sitefx_leaves_swayslow = lsways
    }
    let lswayf = parseFloat(jQuery('#sitefx_leaves').attr('data-swayfast'));
    if(!isNaN(lswayf)){
      sitefx_leaves_swayfast = lswayf
    }
    let lrotas = parseFloat(jQuery('#sitefx_leaves').attr('data-rotationslow'));
    if(!isNaN(lrotas)){
      sitefx_leaves_rotationslow = lrotas
    }
    let lrotaf = parseFloat(jQuery('#sitefx_leaves').attr('data-rotationfast'));
    if(!isNaN(lrotaf)){
      sitefx_leaves_rotationfast = lrotaf
    }

    jQuery("#sitefx_leaves .sitefx_container").attr('perspective',600);

    let limg = jQuery('#sitefx_leaves').attr('data-image');
    if(limg&&limg!=''){
      sitefx_leaves_image = limg;
    }

    sitefx_leaves_leafimage.src=sitefx_leaves_image;
}


/**
 * Resize the leaves canvas to fit the window.
 */
function sitefx_leaves_fit_canvas(){
  if(sitefx_leaves_cvs){
    sitefx_leaves_cvs.width = jQuery(window).width();  
    sitefx_leaves_cvs.height = jQuery(document).height();
    for (let leaf of sitefx_leaves_leaves) {
      leaf.update_size();
    }
  }
}

/**
 * Generate a random number between min and max.
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function sitefx_leaves_random(min, max) {
  return min + Math.random() * (max - min);
}

/**
 * Class representing a single leaf in the effect.
 */
class sitefx_leaves_leaf {
  constructor() {
    this.reset();
  }
  /** Reset leaf properties to initial state. */
  reset() {

    this.size = sitefx_leaves_random(sitefx_leaves_sizesmall, sitefx_leaves_sizelarge);

    this.speedY = sitefx_leaves_random(sitefx_leaves_fallslow,sitefx_leaves_fallfast);
    this.speedX = sitefx_leaves_random(-0.5, 0.5);
    this.rotation = sitefx_leaves_random(0, 360);

    this.swaySpeed = sitefx_leaves_random(sitefx_leaves_swayslow*0.5, sitefx_leaves_swayfast*0.5);

    let rotseed=sitefx_leaves_random(sitefx_leaves_rotationslow, sitefx_leaves_rotationfast)
    this.rotationSpeed = sitefx_leaves_random(-rotseed, rotseed);

    this.flipAngle = sitefx_leaves_random(0, 360);
    this.flipSpeed = sitefx_leaves_random(sitefx_leaves_flipslow, sitefx_leaves_flipfast);

    this.x = sitefx_leaves_random(0, sitefx_leaves_cvs.width);
    this.y = sitefx_leaves_random(-this.size*2, -(sitefx_leaves_cvs.height*this.speedY));
    this.z = sitefx_leaves_random(-100, 100);
  }

  /** Update leaf position and animation state. */
  update() {
    this.y += this.speedY;
    this.x += this.speedX;

    this.swayOffset = Math.sin(this.y * this.swaySpeed + this.z);
    this.x += this.swayOffset;

    this.rotation += this.rotationSpeed;
    this.flipAngle += this.flipSpeed;

    if (this.y > sitefx_leaves_cvs.height + 100) {
      this.reset();
    }
  }

  /** Update leaf size (if needed). */
  update_size() {
    //this.size = this.size * this.ratio;
  }

  /** Draw the leaf on the canvas. */
  draw() {
      if (!sitefx_leaves_leafimage.complete || !sitefx_leaves_leafimage.naturalWidth) { return; }

      // --- Y-based perspective ---
      const minYScale = 1; // smallest when at top of screen
      const maxYScale = (100*0.02); // largest when near bottom
      const normalizedY = this.y / sitefx_leaves_cvs.height;
      const yScale = minYScale + (maxYScale - minYScale) * normalizedY;

      // --- Z-based perspective ---
      const focalLength = 600; // controls perspective depth feel
      const zScale = focalLength / (focalLength - this.z); // z: −∞ → 0

      // --- Final combined scale ---
      const scale = yScale * zScale;

      const drawSize = this.size * scale;


      sitefx_leaves_con.save();
      sitefx_leaves_con.translate(this.x, this.y);
      sitefx_leaves_con.rotate(this.rotation * Math.PI / 180);

      const scaleY = Math.sin(this.flipAngle * Math.PI / 180);
      sitefx_leaves_con.scale(1, scaleY);

      // Use ratio for drawing the image
      sitefx_leaves_con.drawImage(sitefx_leaves_leafimage, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      sitefx_leaves_con.restore();
  }

  /** Destroy the leaf (cleanup). */
  destroy() {
    // Currently nothing special is required
  }

}

/**
 * Add leaves to the effect and start animation.
 */
function sitefx_leaves_add_leaves() {
  sitefx_destroy_leaves();
  for (let i = 0; i < sitefx_leaves_count; i++) {
    sitefx_leaves_leaves.push(new sitefx_leaves_leaf());
  }
  sitefx_leaves_leafimage.onload = () => {
    sitefx_leaves_add_leaves();
    sitefx_leaves_animate();
  };
}

/**
 * Remove all leaves and stop animation.
 */
function sitefx_destroy_leaves() {
  sitefx_leaves_stop();
  for (let leaf of sitefx_leaves_leaves) {
    leaf.reset();
  }
  sitefx_leaves_leaves.length = 0;
}

/**
 * Animate all leaves on the canvas.
 */
function sitefx_leaves_animate() {
  sitefx_leaves_con.clearRect(0, 0, sitefx_leaves_cvs.width, sitefx_leaves_cvs.height);
  for (let leaf of sitefx_leaves_leaves) {
    leaf.update();
    leaf.draw();
  }
  sitefx_leaves_frames=requestAnimationFrame(sitefx_leaves_animate);
}

/**
 * Stop the leaves animation.
 */
function sitefx_leaves_stop() {
  if (sitefx_leaves_frames) {
    cancelAnimationFrame(sitefx_leaves_frames);
    sitefx_leaves_frames = null;
  }
}