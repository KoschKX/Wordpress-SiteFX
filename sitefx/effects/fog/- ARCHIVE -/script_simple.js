jQuery(document).ready(function(){
/**
 * Initializes the fog effect if the current page matches the configured pages.
 * @function
 * @memberof sitefx_fog
 */
  if(!sitefx_fog_check_pages()){return;}

  sitefx_fog_create();
  sitefx_fog_options();
});

/**
 * Creates the fog overlay container in the DOM if it does not already exist.
 * @function
 * @memberof sitefx_fog
 */
function sitefx_fog_create(){
  if(jQuery('#sitefx_fog').length){return;}
  jQuery('body').append('<div id="sitefx_fog"></div>');
  jQuery('#sitefx_fog').append('<div class="sitefx_container"></div>');
}

/**
 * Applies fog effect options from global configuration to CSS variables.
 * Handles browser-specific fixes and mask settings.
 * @function
 * @memberof sitefx_fog
 */
function sitefx_fog_options(){
  if(jQuery('#sitefx_fog').length==0){return;}
  setTimeout(function(){

    let options=sitefx_fog_opts;

    let opacity=parseFloat(options['fog_opacity'])*0.01;
    let blendmode=options['fog_blendmode']; if(blendmode&&blendmode.indexOf(':')){ blendmode=blendmode.split(':')[0];}
    /* SAFARI FIX */
    if(blendmode=='soft-light'&&jQuery('body').attr('data-browser')=='safari'){
      blendmode='lighten'; opacity=Math.min(opacity * 0.1, 1);
    }
    document.documentElement.style.setProperty('--fog_opacity', opacity);
    document.documentElement.style.setProperty('--fog_blendmode', blendmode);

    let swirlSpeed=parseFloat(options['fog_swirl_speed'])||30;
    document.documentElement.style.setProperty('--fog_swirl_speed', swirlSpeed + 's');

    let maskid=options['fog_mask_id'];
    let maskimage; let maskrepeat; let maskposition; let masksize;
    if(maskid){
      let maskobj=jQuery(maskid);
      if(maskobj.length){
        maskimage=maskobj.css('mask-image');
        maskrepeat=maskobj.css('mask-repeat');
        maskposition=maskobj.css('mask-position');
        masksize=maskobj.css('mask-size');

        document.documentElement.style.setProperty('--fog_maskimage', maskimage);
        document.documentElement.style.setProperty('--fog_maskrepeat', maskrepeat);
        document.documentElement.style.setProperty('--fog_maskposition', maskposition);
        document.documentElement.style.setProperty('--fog_masksize', masksize);
      }
    }

    let zindex=parseInt(options['fog_zindex']);
    document.documentElement.style.setProperty('--fog_zindex', zindex);

  },0);
}

/**
 * Checks if the current page matches any of the configured fog effect pages.
 * @function
 * @memberof sitefx_fog
 * @returns {boolean} True if the effect should be applied, false otherwise.
 */
function sitefx_fog_check_pages(){
  let pages = sitefx_fog_opts['fog_pages'].split(',');
  let found = false;
  pages.forEach(function(page, index){
    if(page=='*'||jQuery('body').hasClass(page)){found = true;}
  })
  return found;
}