jQuery(document).ready(function(){
/**
 * Initializes the shake effect if the current page matches the configured pages.
 * @function
 * @memberof sitefx_shake
 */
  if(!sitefx_shake_check_pages()){return;}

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
    let options=sitefx_shake_opts;

    let opacity=parseFloat(options['shake_opacity'])*0.01;
    let blendmode=options['shake_blendmode']; if(blendmode&&blendmode.indexOf(':')){ blendmode=blendmode.split(':')[0];}
    /* SAFARI FIX */
    if(blendmode=='soft-light'&&jQuery('body').attr('data-browser')=='safari'){
      blendmode='lighten'; opacity=Math.min(opacity * 0.1, 1);
    }
    document.documentElement.style.setProperty('--shake_opacity', opacity);
    document.documentElement.style.setProperty('--shake_blendmode', blendmode);

    let maskid=options['shake_mask_id'];
    let maskimage; let maskrepeat; let maskposition; let masksize;
    if(maskid){
      let maskobj=jQuery(maskid);
      if(maskobj.length){
        maskimage=maskobj.css('mask-image');
        maskrepeat=maskobj.css('mask-repeat');
        maskposition=maskobj.css('mask-position');
        masksize=maskobj.css('mask-size');

        document.documentElement.style.setProperty('--shake_maskimage', maskimage);
        document.documentElement.style.setProperty('--shake_maskrepeat', maskrepeat);
        document.documentElement.style.setProperty('--shake_maskposition', maskposition);
        document.documentElement.style.setProperty('--shake_masksize', masksize);
      }
    }

    let zindex=parseInt(options['shake_zindex']);
    document.documentElement.style.setProperty('--shake_zindex', zindex);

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