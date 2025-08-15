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
const sitefx_leaves_image = './img/leaf.png';


jQuery(document).ready(function() {
  if(!sitefx_leaves_check_pages()){return;}
  sitefx_leaves_create();
  sitefx_leaves_options();
});

jQuery(window).on('resize', function() {
   sitefx_leaves_fit_canvas();
   //sitefx_leaves_get_values();
});

function sitefx_leaves_create(){
  if(jQuery('#sitefx_leaves').length){return;}
  jQuery('body').append('<div id="sitefx_leaves"></div>');
  jQuery('#sitefx_leaves').append('<div class="sitefx_container"><canvas /></div>');

  sitefx_leaves_cvs = jQuery('#sitefx_leaves canvas')[0]; sitefx_leaves_con = sitefx_leaves_cvs.getContext('2d');
}

function sitefx_leaves_check_pages(){
  let pages = sitefx_leaves_opts['leaves_pages'].split(',');
  let found = false;
  pages.forEach(function(page, index){
    if(page=='*'||jQuery('body').hasClass(page)){found = true;}
  })
  return found;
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

    let count=parseInt(options['leaves_count']);
    let interval=parseInt(options['leaves_update_interval']);
    let duration=parseInt(options['leaves_glow_duration']);

    if(count){jQuery('#sitefx_leaves').attr('data-count', count);}
    if(interval){jQuery('#sitefx_leaves').attr('data-interval', interval);}
    if(duration){jQuery('#sitefx_leaves').attr('data-duration', duration);}

    let sizesmall=parseFloat(options['leaves_size_small']);
    let sizelarge=parseFloat(options['leaves_size_large']);
    let fallslow=parseFloat(options['leaves_fall_slow'])*0.1;
    let fallfast=parseFloat(options['leaves_fall_fast'])*0.1;
    let flipslow=parseFloat(options['leaves_flip_slow'])*0.1;
    let flipfast=parseFloat(options['leaves_flip_fast'])*0.1;
    let swayslow=parseFloat(options['leaves_sway_slow'])*0.1;
    let swayfast=parseFloat(options['leaves_sway_fast'])*0.1;
    let rotationslow=parseFloat(options['leaves_rotation_fast'])*0.1;
    let rotationfast=parseFloat(options['leaves_rotation_slow'])*0.1;

    if(sizesmall){jQuery('#sitefx_leaves').attr('data-sizesmall', sizesmall);}
    if(sizelarge){jQuery('#sitefx_leaves').attr('data-sizelarge', sizelarge);}
    if(fallslow){jQuery('#sitefx_leaves').attr('data-fallslow', fallslow);}
    if(fallfast){jQuery('#sitefx_leaves').attr('data-fallfast', fallfast);}
    if(flipslow){jQuery('#sitefx_leaves').attr('data-flipslow', flipslow);}
    if(flipfast){jQuery('#sitefx_leaves').attr('data-flipfast', flipfast);}
    if(swayslow){jQuery('#sitefx_leaves').attr('data-swayslow', swayslow);}
    if(swayfast){jQuery('#sitefx_leaves').attr('data-swayfast', swayfast);}
    if(rotationslow){jQuery('#sitefx_leaves').attr('data-rotationslow', rotationslow);}
    if(rotationfast){jQuery('#sitefx_leaves').attr('data-rotationfast', rotationfast);}

    sitefx_leaves_fit_canvas();
    sitefx_leaves_get_values();
    sitefx_leaves_add_leaves();
    
  },0);
}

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


function sitefx_leaves_fit_canvas(){
  if(sitefx_leaves_cvs){
    sitefx_leaves_cvs.width = jQuery(window).width();  
    sitefx_leaves_cvs.height = jQuery(document).height();
    for (let leaf of sitefx_leaves_leaves) {
      leaf.update_size();
    }
  }
}

function sitefx_leaves_random(min, max) {
  return min + Math.random() * (max - min);
}

class sitefx_leaves_leaf {
  constructor() {
    this.reset();
  }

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

  update_size() {
    //this.size = this.size * this.ratio;
  }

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

  destroy() {
    // Currently nothing special is required
  }

}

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

function sitefx_destroy_leaves() {
  sitefx_leaves_stop();
  for (let leaf of sitefx_leaves_leaves) {
    leaf.reset();
  }
  sitefx_leaves_leaves.length = 0;
}

function sitefx_leaves_animate() {
  sitefx_leaves_con.clearRect(0, 0, sitefx_leaves_cvs.width, sitefx_leaves_cvs.height);
  for (let leaf of sitefx_leaves_leaves) {
    leaf.update();
    leaf.draw();
  }
  sitefx_leaves_frames=requestAnimationFrame(sitefx_leaves_animate);
}

function sitefx_leaves_stop() {
  if (sitefx_leaves_frames) {
    cancelAnimationFrame(sitefx_leaves_frames);
    sitefx_leaves_frames = null;
  }
}



