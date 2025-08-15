jQuery(document).ready(function(){
  sitefx_frost_create();
  sitefx_frost_options();
});

function sitefx_frost_create(){
  if(!sitefx_frost_check_pages()){return;}
  if(jQuery('#sitefx_frost').length){return;}
  jQuery('body').append('<div id="sitefx_frost"></div>');
  jQuery('#sitefx_frost').append('<div class="sitefx_container"></div>');
}

function sitefx_frost_options(){
  if(jQuery('#sitefx_frost').length==0){return;}
  setTimeout(function(){
    let options=sitefx_frost_opts;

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

    let zindex=parseInt(options['frost_zindex']);
    document.documentElement.style.setProperty('--frost_zindex', zindex);

  },0);
}

function sitefx_frost_check_pages(){
  let pages = sitefx_frost_opts['frost_pages'].split(',');
  let found = false;
  pages.forEach(function(page, index){
    if(page=='*'||jQuery('body').hasClass(page)){found = true;}
  })
  return found;
}