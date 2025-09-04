var sitefx_frost = (() => {

  let enabled = true;
  let options = () => {};

  jQuery(document).ready(function(){
  /**
   * Initializes the frost effect by creating the overlay and applying options.
   * @function
   * @memberof sitefx_frost
   */
    create();
    update();
  });

  /**
   * Creates the frost overlay container in the DOM if the current page matches configuration and it does not already exist.
   * @function
   * @memberof sitefx_frost
   */
  function create(){
    jQuery('body').append('<div id="sitefx_frost"></div>');
    jQuery('#sitefx_frost').append('<div class="sitefx_container"></div>');
  }

  /**
   * Applies frost effect options from global configuration to CSS variables and generates dynamic keyframes.
   * Handles browser-specific fixes and mask settings.
   * @function
   * @memberof sitefx_frost
   */
  function update(){
    options = sitefx_options['frost'] || {};
    enabled = options['enabled'];

    setTimeout(function(){

      let opacity=parseFloat(options['frost_opacity'])*0.01;
      let blendmode=options['frost_blendmode']; if(blendmode&&blendmode.indexOf(':')){ blendmode=blendmode.split(':')[0];}
      /* SAFARI FIX */
      if(blendmode=='soft-light'&&jQuery('body').attr('data-browser')=='safari'){
        blendmode='lighten'; opacity=Math.min(opacity * 0.1, 1);
      }
      document.documentElement.style.setProperty('--frost_opacity', opacity);
      document.documentElement.style.setProperty('--frost_blendmode', blendmode);

      let maskid=options['frost_mask_id'];
      let maskimage; let maskrepeat; let maskposition; let masksize;
      if(maskid){
        let maskobj=jQuery(maskid);
        if(maskobj.length){
          maskimage=maskobj.css('mask-image');
          maskrepeat=maskobj.css('mask-repeat');
          maskposition=maskobj.css('mask-position');
          masksize=maskobj.css('mask-size');

          document.documentElement.style.setProperty('--frost_maskimage', maskimage);
          document.documentElement.style.setProperty('--frost_maskrepeat', maskrepeat);
          document.documentElement.style.setProperty('--frost_maskposition', maskposition);
          document.documentElement.style.setProperty('--frost_masksize', masksize);
        }
      }

      let frequency=parseFloat(options['frost_frequency'])||30;
      document.documentElement.style.setProperty('--frost_frequency', frequency + 's');

      let fadeDuration=parseFloat(options['frost_fade_duration'])||15;
      document.documentElement.style.setProperty('--frost_fade_duration', fadeDuration);
      
      // Generate dynamic keyframes based on fade duration
      sitefx_frost_generate_keyframes(fadeDuration);

      let zindex=parseInt(options['frost_zindex']);
      document.documentElement.style.setProperty('--frost_zindex', zindex);

    },0);
  }

  /**
   * Checks if the current page matches any of the configured frost effect pages.
   * @function
   * @memberof sitefx_frost
   * @returns {boolean} True if the effect should be applied, false otherwise.
   */
  function sitefx_frost_check_pages(){
    let pages = sitefx_frost_opts['frost_pages'].split(',');
    let found = false;
    pages.forEach(function(page, index){
      if(page=='*'||jQuery('body').hasClass(page)){found = true;}
    })
    return found;
  }

  /**
   * Generates and injects dynamic CSS keyframes for the frost animation based on fade duration.
   * Updates the animation on the frost container.
   * @function
   * @memberof sitefx_frost
   * @param {number} fadeDuration - Duration of the fade effect in seconds.
   */
  function sitefx_frost_generate_keyframes(fadeDuration) {
    // Remove existing dynamic keyframes
    let existingStyle = document.getElementById('frost-dynamic-keyframes');
    if (existingStyle) {
      existingStyle.remove();
    }
    
    // Calculate keyframe percentages based on fade duration
    let fadeStart = Math.max(0, 100 - (fadeDuration * 2));
    let fadePeakStart = Math.max(0, 100 - (fadeDuration * 1.5));
    let fadePeakEnd = Math.max(0, 100 - (fadeDuration * 0.5));
    let fadeEnd = Math.max(0, 100 - (fadeDuration * 0.2));
    
    // Create dynamic CSS
    let dynamicCSS = `
      @keyframes frostAnimationDynamic {
        0% { opacity: 0; }
        ${fadeStart}% { opacity: 0; }
        ${fadePeakStart}% { opacity: var(--frost_opacity); }
        ${fadePeakEnd}% { opacity: var(--frost_opacity); }
        ${fadeEnd}% { opacity: 0.01; }
        100% { opacity: 0; }
      }
      @-webkit-keyframes frostAnimationDynamic {
        0% { opacity: 0; }
        ${fadeStart}% { opacity: 0; }
        ${fadePeakStart}% { opacity: var(--frost_opacity); }
        ${fadePeakEnd}% { opacity: var(--frost_opacity); }
        ${fadeEnd}% { opacity: 0.01; }
        100% { opacity: 0; }
      }
    `;
    
    // Inject dynamic CSS
    let styleElement = document.createElement('style');
    styleElement.id = 'frost-dynamic-keyframes';
    styleElement.textContent = dynamicCSS;
    document.head.appendChild(styleElement);
    
    // Update animation to use dynamic keyframes
    let container = document.querySelector('#sitefx_frost .sitefx_container');
    if (container) {
      container.style.animationName = 'frostAnimationDynamic';
      container.style.webkitAnimationName = 'frostAnimationDynamic';
    }
  }

})();