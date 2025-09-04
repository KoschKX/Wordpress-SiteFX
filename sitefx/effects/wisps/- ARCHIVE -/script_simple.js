var sitefx_leaves = (() => {

  /**
   * Wisps particle array
   * @type {Array<sitefx_wisp>}
   */
  var sitefx_wisps_pxs = [];
  /**
   * Wisps update interval in ms
   * @type {number}
   */
  var sitefx_wisps_intv = 50;
  /**
   * Wisps particle count
   * @type {number}
   */
  var sitefx_wisps_count = 100;

  /**
   * Wisps color objects (A, B, C)
   * @type {{r:number,g:number,b:number,a:number}}
   */
  var sitefx_wisps_colorA = { r: 255, g: 255, b: 255, a: 0.5 };
  var sitefx_wisps_colorB = { r: 255, g: 255, b: 255, a: 0.5 };
  var sitefx_wisps_colorC = { r: 255, g: 255, b: 255, a: 0.5 };
  var sitefx_wisps_glowA = { r: 255, g: 255, b: 255, a: 1 };
  var sitefx_wisps_glowB = { r: 255, g: 255, b: 255, a: 1 };
  var sitefx_wisps_glowC = { r: 255, g: 255, b: 255, a: 1 };

  /**
   * Wisps color and glow opacity/falloff
   * @type {number}
   */
  var sitefx_wisps_color_opacity = 0.5;
  var sitefx_wisps_glow_opacity = 1.0;
  var sitefx_wisps_color_falloff = 0.25;
  var sitefx_wisps_glow_falloff = 0.5;

  /**
   * Wisps glow duration in ms
   * @type {number}
   */
  var sitefx_wisps_glow_duration = 1000;

  /**
   * Wisps canvas and context
   * @type {HTMLCanvasElement}
   */
  var sitefx_wisps_cvs;
  /**
   * @type {CanvasRenderingContext2D}
   */
  var sitefx_wisps_con;
  /**
   * Gradient object
   * @type {CanvasGradient}
   */
  var sitefx_wisps_g;
  /**
   * Wisps interval function
   * @type {number}
   */
  var sitefx_wisps_intv_func;

  /**
   * Wisps glow targets (desktop, mobile)
   * @type {string}
   */
  var sitefx_wisps_glowtarget = 'ul li a';
  var sitefx_wisps_glowtarget_mobile = 'body.mobile,body[data-mobile=true]';


  /**
   * Initialize wisps effect on document ready if enabled for current page.
   */
  jQuery(document).ready(function() {
    if (!sitefx_wisps_check_pages()) {
      return;
    }
    sitefx_wisps_create();
    sitefx_wisps_options();
  });


  /**
   * Resize handler for wisps canvas and values.
   */
  jQuery(window).on('resize', function() {
    sitefx_wisps_fit_canvas();
    sitefx_wisps_get_values();
  });


  /**
   * Creates the wisps effect container and canvas in the DOM.
   * @function
   */
  function sitefx_wisps_create() {
    if (jQuery('#sitefx_wisps').length) {
      return;
    }
    jQuery('body').append('<div id="sitefx_wisps"></div>');
    jQuery('#sitefx_wisps').append('<div class="sitefx_container"><canvas /></div>');
    sitefx_wisps_cvs = jQuery('#sitefx_wisps canvas')[0];
    sitefx_wisps_con = sitefx_wisps_cvs.getContext('2d');
    sitefx_wisps_intv_func = setInterval(sitefx_wisps_draw_wisps, sitefx_wisps_intv);
  }


  /**
   * Applies wisps effect options from global config to CSS variables and DOM attributes.
   * Handles browser-specific blend mode fixes, mask settings, and wisps parameters.
   * @function
   */
  function sitefx_wisps_options() {
    if (jQuery('#sitefx_wisps').length === 0) {
      return;
    }
    setTimeout(function() {
      /**
       * @type {Object} sitefx_wisps_opts - Global wisps options object
       */
      let options = sitefx_wisps_opts;

      let opacity = parseFloat(options['opacity']);
      let blendmode = options['blendmode'];
      if (blendmode && blendmode.indexOf(':')) {
        blendmode = blendmode.split(':')[0];
      }
      if (blendmode === 'soft-light' && jQuery('body').attr('data-browser') === 'safari') {
        blendmode = 'lighten';
        opacity = Math.min(opacity * 0.1, 1);
      }
      document.documentElement.style.setProperty('--wisps_opacity', opacity);
      document.documentElement.style.setProperty('--wisps_blendmode', blendmode);

      let maskid = options['mask_id'];
      let maskimage, maskrepeat, maskposition, masksize;
      if (maskid) {
        let maskobj = jQuery(maskid);
        if (maskobj.length) {
          maskimage = maskobj.css('mask-image');
          maskrepeat = maskobj.css('mask-repeat');
          maskposition = maskobj.css('mask-position');
          masksize = maskobj.css('mask-size');

          document.documentElement.style.setProperty('--wisps_maskimage', maskimage);
          document.documentElement.style.setProperty('--wisps_maskrepeat', maskrepeat);
          document.documentElement.style.setProperty('--wisps_maskposition', maskposition);
          document.documentElement.style.setProperty('--wisps_masksize', masksize);
        }
      }

      /**
       * @type {number} zindex - CSS z-index for wisps overlay
       */
      let zindex = parseInt(options['wisps_zindex']);
      document.documentElement.style.setProperty('--wisps_zindex', zindex);

      /**
       * Wisps parameters from options
       */
      let count = parseInt(options['wisps_count']);
      let interval = parseInt(options['wisps_update_interval']);
      let duration = parseInt(options['wisps_glow_duration']);
      let colorA = options['wisps_color_a'];
      let colorB = options['wisps_color_b'];
      let colorC = options['wisps_color_c'];
      let colorO = options['wisps_color_opacity'];
      let colorFO = options['wisps_color_falloff'];
      let glowA = options['wisps_glow_a'];
      let glowB = options['wisps_glow_b'];
      let glowC = options['wisps_glow_c'];
      let glowO = options['wisps_glow_opacity'];
      let glowFO = options['wisps_glow_falloff'];

      let glowTarget = options['wisps_glow_target'];
      let glowTargetM = options['wisps_glow_mobile'];
      if (glowTarget && glowTarget !== '') { sitefx_wisps_glowtarget = glowTarget; }
      if (glowTargetM && glowTargetM !== '') { sitefx_wisps_glowtarget_mobile = glowTargetM; }

      if (count) { jQuery('#sitefx_wisps').attr('data-count', count); }
      if (interval) { jQuery('#sitefx_wisps').attr('data-interval', interval); }

      if (colorA) { jQuery('#sitefx_wisps').attr('data-color_a', colorA); }
      if (colorB) { jQuery('#sitefx_wisps').attr('data-color_b', colorB); }
      if (colorC) { jQuery('#sitefx_wisps').attr('data-color_c', colorC); }
      if (colorO) { jQuery('#sitefx_wisps').attr('data-color_opacity', colorO); }
      if (colorFO) { jQuery('#sitefx_wisps').attr('data-color_falloff', colorFO); }

      if (glowA) { jQuery('#sitefx_wisps').attr('data-glow_a', glowA); }
      if (glowB) { jQuery('#sitefx_wisps').attr('data-glow_b', glowB); }
      if (glowC) { jQuery('#sitefx_wisps').attr('data-glow_c', glowC); }
      if (glowO) { jQuery('#sitefx_wisps').attr('data-glow_opacity', glowO); }
      if (glowFO) { jQuery('#sitefx_wisps').attr('data-glow_faloff', glowFO); }

      if (duration) { jQuery('#sitefx_wisps').attr('data-duration', duration); }

      sitefx_wisps_fit_canvas();
      sitefx_wisps_get_values();
      sitefx_wisps_add_wisps();
      sitefx_wisps_interaction();
    }, 0);
  }


  /**
   * Gets wisps color, glow, and animation values from DOM attributes and updates global variables.
   * @function
   */
  function sitefx_wisps_get_values() {
    let colA = jQuery('#sitefx_wisps').attr('data-color_a');
    let colB = jQuery('#sitefx_wisps').attr('data-color_b');
    let colC = jQuery('#sitefx_wisps').attr('data-color_c');
    let colO = parseInt(jQuery('#sitefx_wisps').attr('data-color_opacity'));
    let colFO = parseInt(jQuery('#sitefx_wisps').attr('data-color_falloff'));

    sitefx_wisps_colorA = sitefx_wisps_hexToRGB(colA);
    sitefx_wisps_colorB = sitefx_wisps_hexToRGB(colB);
    sitefx_wisps_colorC = sitefx_wisps_hexToRGB(colC);
    if (!isNaN(colO)) {
      sitefx_wisps_color_opacity = colO * 0.01;
      sitefx_wisps_colorA.a = sitefx_wisps_color_opacity;
      sitefx_wisps_colorB.a = sitefx_wisps_color_opacity;
      sitefx_wisps_colorC.a = sitefx_wisps_color_opacity;
    }
    if (!isNaN(colFO)) {
      sitefx_wisps_color_falloff = colFO * 0.01;
    }

    let glwA = jQuery('#sitefx_wisps').attr('data-glow_a');
    let glwB = jQuery('#sitefx_wisps').attr('data-glow_b');
    let glwC = jQuery('#sitefx_wisps').attr('data-glow_c');
    let glwO = parseInt(jQuery('#sitefx_wisps').attr('data-glow_opacity'));
    let glwFO = parseInt(jQuery('#sitefx_wisps').attr('data-glow_faloff'));

    sitefx_wisps_glowA = sitefx_wisps_hexToRGB(glwA);
    sitefx_wisps_glowB = sitefx_wisps_hexToRGB(glwB);
    sitefx_wisps_glowC = sitefx_wisps_hexToRGB(glwC);
    if (!isNaN(glwO)) {
      sitefx_wisps_glow_opacity = glwO * 0.01;
      sitefx_wisps_glowA.a = sitefx_wisps_glow_opacity;
      sitefx_wisps_glowB.a = sitefx_wisps_glow_opacity;
      sitefx_wisps_glowC.a = sitefx_wisps_glow_opacity;
    }
    if (!isNaN(glwFO)) {
      sitefx_wisps_glow_falloff = glwFO * 0.01;
    }

    let gdur = jQuery('#sitefx_wisps').attr('data-duration');
    if (!isNaN(gdur)) {
      sitefx_wisps_glow_duration = parseInt(gdur);
    }

    let wcnt = jQuery('#sitefx_wisps').attr('data-count');
    if (!isNaN(wcnt)) {
      sitefx_wisps_count = wcnt;
    }

    let wint = jQuery('#sitefx_wisps').attr('data-interval');
    if (!isNaN(wint)) {
      sitefx_wisps_intv = wint;
    }
  }


  /**
   * Checks if wisps effect should be enabled for the current page.
   * @returns {boolean} True if enabled for this page, false otherwise
   */
  function sitefx_wisps_check_pages() {
    let pages = sitefx_wisps_opts['wisps_pages'].split(',');
    let found = false;
    pages.forEach(function(page) {
      if (page === '*' || jQuery('body').hasClass(page)) {
        found = true;
      }
    });
    return found;
  }


  /**
   * Sets up wisps color/glow interaction handlers for desktop and mobile targets.
   * @function
   */
  function sitefx_wisps_interaction() {
    let targets = jQuery(sitefx_wisps_glowtarget + ',' + sitefx_wisps_glowtarget_mobile);

    let oColorA = sitefx_wisps_colorA; oColorA.a = sitefx_wisps_color_opacity;
    let oColorB = sitefx_wisps_colorB; oColorB.a = sitefx_wisps_color_opacity;
    let oColorC = sitefx_wisps_colorC; oColorC.a = sitefx_wisps_color_opacity;
    let oColorFO = sitefx_wisps_color_falloff;

    if (targets && targets.length) {
      // DESKTOP
      jQuery(sitefx_wisps_glowtarget).on('mouseover', function() {
        sitefx_wisps_glow(
          { a: sitefx_wisps_colorA, b: sitefx_wisps_colorB, c: sitefx_wisps_colorC, f: sitefx_wisps_color_falloff },
          { a: sitefx_wisps_glowA, b: sitefx_wisps_glowB, c: sitefx_wisps_glowC, f: sitefx_wisps_glow_falloff },
          sitefx_wisps_glow_duration
        );
      });
      jQuery(sitefx_wisps_glowtarget).on('mouseleave', function() {
        sitefx_wisps_glow(
          { a: sitefx_wisps_glowA, b: sitefx_wisps_glowB, c: sitefx_wisps_glowC, f: sitefx_wisps_glow_falloff },
          { a: oColorA, b: oColorB, c: oColorC, f: oColorFO },
          sitefx_wisps_glow_duration
        );
      });

      // MOBILE
      jQuery(sitefx_wisps_glowtarget_mobile).on('touchstart', function() {
        sitefx_wisps_glow(
          { a: sitefx_wisps_colorA, b: sitefx_wisps_colorB, c: sitefx_wisps_colorC, f: sitefx_wisps_color_falloff },
          { a: sitefx_wisps_glowA, b: sitefx_wisps_glowB, c: sitefx_wisps_glowC, f: sitefx_wisps_glow_falloff },
          sitefx_wisps_glow_duration
        );
      });
      jQuery(sitefx_wisps_glowtarget_mobile).on('touchend', function() {
        sitefx_wisps_glow(
          { a: sitefx_wisps_glowA, b: sitefx_wisps_glowB, c: sitefx_wisps_glowC, f: sitefx_wisps_glow_falloff },
          { a: oColorA, b: oColorB, c: oColorC, f: oColorFO },
          sitefx_wisps_glow_duration
        );
      });
    }
  }


  /**
   * Animates wisps color and falloff transitions.
   * @param {Object} start - Starting color/falloff values
   * @param {Object} end - Ending color/falloff values
   * @param {number} dur - Duration in ms
   * @function
   */
  function sitefx_wisps_glow(start, end, dur) {
    sitefx_wisps_animate_rgba(start.a, end.a, dur, function(rgba) {
      sitefx_wisps_colorA = rgba;
    });
    sitefx_wisps_animate_rgba(start.b, end.b, dur, function(rgba) {
      sitefx_wisps_colorB = rgba;
    });
    sitefx_wisps_animate_rgba(start.c, end.c, dur, function(rgba) {
      sitefx_wisps_colorC = rgba;
    });
    sitefx_wisps_animate_falloff(start.f, end.f, dur, function(fo) {
      sitefx_wisps_color_falloff = fo;
    });
  }


  /**
   * Animates RGBA color transition for wisps.
   * @param {Object} startRGBA - Starting RGBA color
   * @param {Object} endRGBA - Ending RGBA color
   * @param {number} duration - Duration in ms
   * @param {function} onUpdate - Callback for each frame
   * @param {function} [onComplete] - Callback on completion
   */
  function sitefx_wisps_animate_rgba(startRGBA, endRGBA, duration, onUpdate, onComplete) {
    const startTime = performance.now();
    function step(now) {
      const t = Math.min((now - startTime) / duration, 1);
      const r = Math.round(startRGBA.r + (endRGBA.r - startRGBA.r) * t);
      const g = Math.round(startRGBA.g + (endRGBA.g - startRGBA.g) * t);
      const b = Math.round(startRGBA.b + (endRGBA.b - startRGBA.b) * t);
      const a = (startRGBA.a + (endRGBA.a - startRGBA.a) * t);
      onUpdate({ r, g, b, a });
      if (t < 1) {
        requestAnimationFrame(step);
      } else if (onComplete) {
        onComplete();
      }
    }
    requestAnimationFrame(step);
  }

  /**
   * Animates falloff transition for wisps.
   * @param {number} startFO - Starting falloff
   * @param {number} endFO - Ending falloff
   * @param {number} duration - Duration in ms
   * @param {function} onUpdate - Callback for each frame
   * @param {function} [onComplete] - Callback on completion
   */
  function sitefx_wisps_animate_falloff(startFO, endFO, duration, onUpdate, onComplete) {
    const startTime = performance.now();
    function step(now) {
      const t = Math.min((now - startTime) / duration, 1);
      const fo = (startFO + (endFO - startFO) * t);
      onUpdate(fo);
      if (t < 1) {
        requestAnimationFrame(step);
      } else if (onComplete) {
        onComplete();
      }
    }
    requestAnimationFrame(step);
  }


  /**
   * Fits wisps canvas to window/document size.
   * @function
   */
  function sitefx_wisps_fit_canvas() {
    if (sitefx_wisps_cvs) {
      sitefx_wisps_cvs.width = jQuery(window).width();
      sitefx_wisps_cvs.height = jQuery(document).height();
    }
  }


  /**
   * Adds wisps particles to the array and resets them.
   * @function
   */
  function sitefx_wisps_add_wisps() {
    for (var i = 0; i < sitefx_wisps_count; i++) {
      sitefx_wisps_pxs[i] = new sitefx_wisp();
      sitefx_wisps_pxs[i].reset();
    }
  }


  /**
   * Draws all wisps particles on the canvas.
   * @function
   */
  function sitefx_wisps_draw_wisps() {
    sitefx_wisps_con.clearRect(0, 0, sitefx_wisps_cvs.width, sitefx_wisps_cvs.height);
    for (var i = 0; i < sitefx_wisps_pxs.length; i++) {
      sitefx_wisps_pxs[i].fade();
      sitefx_wisps_pxs[i].move();
      sitefx_wisps_pxs[i].draw();
    }
  }


  /**
   * Wisps particle class.
   * @constructor
   */
  function sitefx_wisp() {
    /**
     * Wisps particle settings
     * @type {Object}
     */
    this.s = { ttl: 8000, xmax: 5, ymax: 2, rmax: 10, rt: 1, xdef: 960, ydef: 540, xdrift: 4, ydrift: 4, random: true, blink: true };

    /**
     * Resets particle position and properties.
     * @function
     */
    this.reset = function() {
      this.x = (this.s.random ? sitefx_wisps_cvs.width * Math.random() : this.s.xdef);
      this.y = (this.s.random ? sitefx_wisps_cvs.height * Math.random() : this.s.ydef);
      this.r = ((this.s.rmax - 1) * Math.random()) + 1;
      this.dx = (Math.random() * this.s.xmax) * (Math.random() < .5 ? -1 : 1);
      this.dy = (Math.random() * this.s.ymax) * (Math.random() < .5 ? -1 : 1);
      this.hl = (this.s.ttl / sitefx_wisps_intv) * (this.r / this.s.rmax);
      this.rt = Math.random() * this.hl;
      this.s.rt = Math.random() + 1;
      this.stop = Math.random() * .2 + .4;
      this.s.xdrift *= Math.random() * (Math.random() < .5 ? -1 : 1);
      this.s.ydrift *= Math.random() * (Math.random() < .5 ? -1 : 1);
    };

    /**
     * Fades particle by incrementing runtime.
     * @function
     */
    this.fade = function() {
      this.rt += this.s.rt;
    };

    /**
     * Draws particle on canvas.
     * @function
     */
    this.draw = function() {
      if (this.s.blink && (this.rt <= 0 || this.rt >= this.hl)) this.s.rt = this.s.rt * -1;
      else if (this.rt >= this.hl) this.reset();

      var falloff = sitefx_wisps_color_falloff;
      var newo = (1 - (this.rt / this.hl)) * sitefx_wisps_colorA.a;

      sitefx_wisps_con.beginPath();
      sitefx_wisps_con.arc(this.x, this.y, this.r, 0, Math.PI * 2, true);
      sitefx_wisps_con.closePath();
      var cr = this.r * newo;

      // Safety checks to ensure finite values for createRadialGradient
      var safeX = isFinite(this.x) ? this.x : 0;
      var safeY = isFinite(this.y) ? this.y : 0;
      var safeR = isFinite(cr) && cr > 0 ? cr : 1;

      sitefx_wisps_g = sitefx_wisps_con.createRadialGradient(safeX, safeY, 0, safeX, safeY, safeR);
      sitefx_wisps_g.addColorStop(0.0, 'rgba(' + sitefx_wisps_colorA.r + ',' + sitefx_wisps_colorA.g + ',' + sitefx_wisps_colorA.b + ',' + (newo) + ')');
      sitefx_wisps_g.addColorStop(this.stop, 'rgba(' + sitefx_wisps_colorB.r + ',' + sitefx_wisps_colorB.g + ',' + sitefx_wisps_colorB.b + ',' + (newo * falloff) + ')');
      sitefx_wisps_g.addColorStop(1.0, 'rgba(' + sitefx_wisps_colorC.r + ',' + sitefx_wisps_colorC.g + ',' + sitefx_wisps_colorC.b + ',0)');
      sitefx_wisps_con.fillStyle = sitefx_wisps_g;
      sitefx_wisps_con.fill();
    };

    /**
     * Moves particle position based on velocity and runtime.
     * @function
     */
    this.move = function() {
      this.x += (this.rt / this.hl) * this.dx;
      this.y += (this.rt / this.hl) * this.dy;
      if (this.x > sitefx_wisps_cvs.width || this.x < 0) this.dx *= -1;
      if (this.y > sitefx_wisps_cvs.height || this.y < 0) this.dy *= -1;
    };

    /**
     * Gets X position of particle.
     * @returns {number}
     */
    this.getX = function() { return this.x; };
    /**
     * Gets Y position of particle.
     * @returns {number}
     */
    this.getY = function() { return this.y; };
  }


  /**
   * Converts hex color string to RGB object.
   * @param {string} hex - Hex color string
   * @returns {{r:number,g:number,b:number}}
   */
  function sitefx_wisps_hexToRGB(hex) {
    if (!hex) { return { r: 0, g: 0, b: 0 }; }
    hex = hex.replace(/^#/, '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    let num = parseInt(hex, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

})();