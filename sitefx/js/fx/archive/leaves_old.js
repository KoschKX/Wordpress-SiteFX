var falling = true;

jQuery(document).ready(function() {
  if(!sitefx_leaves_check_pages()){return;}
  
  sitefx_leaves_create();
  sitefx_leaves_options();
  sitefx_leaves_add_leaves();
});

function sitefx_leaves_create(){
  if(jQuery('#sitefx_leaves').length){return;}
  jQuery('body').append('<div id="sitefx_leaves"></div>');
  jQuery('#sitefx_leaves').append('<div class="sitefx_container"></div>');
}

function sitefx_leaves_options(){
  if(jQuery('#sitefx_leaves').length==0){return;}
  setTimeout(function(){
    let options=sitefx_leaves_opts;

    let opacity=parseFloat(options['leaves_opacity'])*0.01;
    let blendmode=options['leaves_blendmode']; if(blendmode&&blendmode.indexOf(':')){ blendmode=blendmode.split(':')[0];}
    /* SAFARI FIX */
    if(blendmode=='soft-light'&&jQuery('body').attr('data-browser')=='safari'){
      blendmode='lighten'; opacity=Math.min(opacity * 0.1, 1);
    }
    document.documentElement.style.setProperty('--leaves_opacity', opacity);
    document.documentElement.style.setProperty('--leaves_blendmode', blendmode);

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

function sitefx_leaves_check_pages(){
  let pages = sitefx_leaves_opts['leaves_pages'].split(',');
  let found = false;
  pages.forEach(function(page, index){
    if(page=='*'||jQuery('body').hasClass(page)){found = true;}
  })
  return found;
}

function sitefx_leaves_add_leaves(){
  TweenLite.set("#sitefx_leaves .sitefx_container",{perspective:600})
  TweenLite.set("img",{xPercent:"-50%",yPercent:"-50%"})

  var total = 30;
  var container = jQuery('#sitefx_leaves .sitefx_container').get(0),  w = jQuery(container).width() , h = jQuery(container).height();
   
   for (i=0; i<total; i++){ 
     var Div = document.createElement('div');
     TweenLite.set(Div,{attr:{class:'dot'},x:R(0,w),y:R(-200,-150),z:R(-200,200)});
     jQuery(container).append(Div);
     animm(Div);
   }
   
   function animm(elm){   
     TweenMax.to(elm,R(6,15),{y:h+100,ease:Linear.easeNone,repeat:-1,delay:-15});
     TweenMax.to(elm,R(4,8),{x:'+=100',rotationZ:R(0,180),repeat:-1,yoyo:true,ease:Sine.easeInOut});
     TweenMax.to(elm,R(2,8),{rotationX:R(0,360),rotationY:R(0,360),repeat:-1,yoyo:true,ease:Sine.easeInOut,delay:-5});
   };

  function R(min,max) {return min+Math.random()*(max-min)};
}