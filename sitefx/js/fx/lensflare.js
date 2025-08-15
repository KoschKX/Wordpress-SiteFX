var cvs,ctx,mousePos,observer;
var single = true;
var usemouse = false;

var target;
var tposition = {x: 0, y: 0}

var start = {x: 0, y: 0};
var center = {x: 0, y: 0};
var end = {x: 0, y: 0};
var duration = 0;

jQuery(document).ready(function() {
  if(!jQuery('#lensflare').length){return;}
  jQuery('#lensflare').append('<canvas />');
  init(1);
});

jQuery(window).on('resize', function() {
   fit_flare_canvas();
});

function init () {

  cvs = jQuery('#lensflare canvas')[0];
  ctx = cvs.getContext("2d");

  fit_flare_canvas();
  //get_flare_values();

  var fire = new flare("screen");

  wait_for_anim(fire);
  
  jQuery(document).on('mousemove', function(e){
    if(jQuery('#lensflare').attr('data-mouse')=='1'){

      mousePos=getMousePos(cvs, e);

      fire.update(mousePos);
    }
  });

  jQuery(window).on('scroll', function() {
      fire.update(center);
  });
  
}

function fit_flare_canvas(){
  if(cvs){
    var oldWidth=cvs.width; var oldHeight=cvs.height;
    var width = jQuery(document).width(); var height =jQuery(document).height();
    cvs.width = width ; cvs.height = height; 
    jQuery('#lensflare canvas').attr("width",width);
    jQuery('#lensflare canvas').attr('height',height);

    get_flare_values();

    if(!target){
      recenter_flare(oldWidth, oldHeight);
      console.log('recenter');
    }
  }
}
function recenter_flare(oldHeight,oldWidth){
    center = scalePoint(center, oldWidth, oldHeight);
    jQuery('#lensflare').attr('data-center-x',center.x);
    jQuery('#lensflare').attr('data-center-y',center.y);
}

function get_flare_values(){

    target = undefined;
    tposition = {x: 0, y: 0}
    start = {x: 0, y: 0};
    center = {x: 0, y: 0};
    end = {x: 0, y: 0};
    aduration = 0;

    let trg = jQuery('#lensflare').attr('data-target');
    if(jQuery(trg).length){
      target = jQuery(trg).eq(0);
      tposition = getTargetPos(target);
    }

    let strtx = jQuery('#lensflare').attr('data-start-x');
    let strty = jQuery('#lensflare').attr('data-start-y');

    let cenx = jQuery('#lensflare').attr('data-center-x');
    let ceny = jQuery('#lensflare').attr('data-center-y');
        if(target){
          cenx=tposition.x+parsePercent(cenx,'x',true);
          ceny=tposition.y+parsePercent(ceny,'y',true);
        }

    let endx = jQuery('#lensflare').attr('data-end-x');
    let endy = jQuery('#lensflare').attr('data-end-y');

    let dur = jQuery('#lensflare').attr('data-duration');

    let mouse=parseInt(jQuery('#lensflare').attr('data-mouse')); 

    if(cenx){center.x=parsePercent(cenx,'x');}
    if(ceny){center.y=parsePercent(ceny,'y');}
    if(strtx){start.x=parsePercent(strtx,'x');}
    if(strty){start.y=parsePercent(strty,'y');}
    if(endx){end.x=parsePercent(endx,'x');}
    if(endy){end.y=parsePercent(endy,'y');}

    duration = parseInt(dur);

    usemouse=mouse;

}

function parsePercent(num,axis,usetarget){
    if(num.toString().indexOf('%') !== -1){
      num=parseFloat(num.replace('%',''));
      if(usetarget){
        if(axis=='x'){
          num = (num / 100) * (jQuery(target).outerWidth());
        }else{
          num = (num / 100) * (jQuery(target).outerHeight());
        }
      }else{
        if(axis=='x'){
          num = (num / 100) * cvs.width;
        }else{
          num = (num / 100) * cvs.height;
        }
      }
    }

    return parseFloat(num);
}

function wait_for_anim(fire) {
    var obcallback = function(mutationsList, observer) {
        mutationsList.forEach(function(mutation) {
            if (mutation.type === 'attributes') {
              if(jQuery('#lensflare').hasClass('animate')){

                animate_flare(fire);

                if(single){
                  observer.disconnect();
                }
              }
            }
        });
    };
    var obconfig = { attributes: true, childList: false, subtree: false };
    observer = new MutationObserver(obcallback);
    observer.observe(jQuery("#lensflare")[0], obconfig);
};

  
function animate_flare(fire){

  if(!usemouse){

    jQuery("#lensflare").removeClass('animate');
    jQuery("#lensflare").addClass('animating');

    fit_flare_canvas();

    let pos={x: 0, y: 0};
    let totalDistance = Math.hypot(end.x - start.x, end.y - start.y);
    let halfwayTriggered = false;

    jQuery({ x: start.x, y: start.y }).animate(
    { x: end.x, y: end.y },
    {
      duration: duration,
      easing: 'swing',
      step: function (now,fx) {
        if (fx.prop === 'x') pos.x = now;
        if (fx.prop === 'y') pos.y = now;

        let currentDistance = Math.hypot(pos.x - start.x, pos.y - start.y);

        fire.update(pos);

        if (!halfwayTriggered) {
          if (currentDistance >= totalDistance / 2) {
            halfwayTriggered = true;
            jQuery('#lensflare').fadeTo(duration/2, 0);
          }
        }

      },
      complete: function(){
        jQuery("#lensflare").removeClass('animating');
        if(single){
          jQuery("#lensflare").html('');
          jQuery("#lensflare").remove();
        }
      }
    });

  }
}

function flare (operation) {

  if(!operation){operation="screen";}

  this.discs = [];
  this.discNum = 9;
  this.t = 0;
  this.draw = function (obj) {
    ctx.globalCompositeOperation = operation;

    var dist = 1 - 
      Math.sqrt(Math.pow((obj.x-cvs.width/2),2)+Math.pow((obj.y-cvs.height/2),2)) /
      Math.sqrt(Math.pow((cvs.width/2),2)+Math.pow((cvs.height/2),2));

    if(dist<0||dist>1){return;}

    for (var i = 0; i < this.discs.length; i++) {

      var angle = degreesToRadians(180)*(this.discs[i].x/cvs.width);

      ctx.beginPath();
      var hue = this.discs[i].hue;
      var grad = ctx.createRadialGradient(this.discs[i].x, this.discs[i].y,0,this.discs[i].x, this.discs[i].y,this.discs[i].dia);
      grad.addColorStop(0,"hsla("+hue+",100%,90%,"+0*dist+")");
      grad.addColorStop(0.9,"hsla("+hue+",100%,90%,"+0.15*dist+")");
      grad.addColorStop(1,"hsla("+hue+",100%,90%,0)");
      ctx.fillStyle = grad;
      ctx.arc(this.discs[i].x, this.discs[i].y, this.discs[i].dia, 0, Math.PI*2);
      ctx.closePath();
      ctx.fill();
      if (i == 0) {

        ctx.beginPath();
        var grad = ctx.createRadialGradient(this.discs[i].x, this.discs[i].y,0,this.discs[i].x, this.discs[i].y,this.discs[i].dia*2);
        grad.addColorStop(0,"rgba(200,220,255,"+0.2*dist+")");
        grad.addColorStop(1,"rgba(200,220,255,0)");
        ctx.fillStyle = grad;
        ctx.arc(this.discs[i].x, this.discs[i].y, this.discs[i].dia*2, 0, Math.PI*2);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        var ease = function (a,b,t) {
          return (b - a) * (1-Math.pow(t-1,2)) + a;
        }
        var spec = ease((this.discs[i].dia/2.5)/2,(this.discs[i].dia/2.5),dist);
        var sdist = (1-Math.pow(Math.abs(dist-1),3))
        var grad = ctx.createRadialGradient(this.discs[i].x, this.discs[i].y,0,this.discs[i].x, this.discs[i].y,spec);
        grad.addColorStop(0.2*sdist,"rgba(255,255,255,"+sdist+")");
        grad.addColorStop(0.6,"hsla("+this.discs[i].hue+",100%,75%,"+.3*sdist+")");
        grad.addColorStop(1,"hsla("+this.discs[i].hue+",100%,40%,0)");
        ctx.fillStyle = grad;
        ctx.arc(this.discs[i].x, this.discs[i].y, this.discs[i].dia/2.5, 0, Math.PI*2);
        ctx.closePath();
        ctx.fill();

        /* CROSS */

        ctx.save();
        var disc = this.discs[i];
        var cx = disc.x;
        var cy = disc.y;
        var length = disc.dia * (dist*3);
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        var grad = ctx.createLinearGradient(-length / 2, 0, length / 2, 0);
        grad.addColorStop(0, "rgba(240,250,255,0)");
        grad.addColorStop(0.5, "rgba(240,250,255," + 0.4 * dist * dist * dist + ")");
        grad.addColorStop(1, "rgba(240,250,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(-length / 2, -2, length, 4);
        ctx.restore(); 
        
        ctx.save();
        var disc = this.discs[i];
        var cx = disc.x;
        var cy = disc.y;
        var length = disc.dia * (dist*3);
        ctx.translate(cx, cy);
        ctx.rotate(angle+degreesToRadians(90));
        var grad = ctx.createLinearGradient(-length / 2, 0, length / 2, 0);
        grad.addColorStop(0, "rgba(240,250,255,0)");
        grad.addColorStop(0.5, "rgba(240,250,255," + 0.4 * dist * dist * dist + ")");
        grad.addColorStop(1, "rgba(240,250,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(-length / 2, -2, length, 4);
        ctx.restore(); 

      }
    }
  };


  function getRotatedLine(x, y, length, angleRad) {
    const dx = Math.cos(angleRad) * (length / 2);
    const dy = Math.sin(angleRad) * (length / 2);

    return {
      x0: x - dx,
      y0: y - dy,
      x1: x + dx,
      y1: y + dy
    };
  }

this.update = function (obj) {
  ctx.clearRect(0,0,cvs.width,cvs.height);
  for (var i = 0; i <= this.discNum; i++) {
      var temp = {};
      var j = i - this.discNum / 2;

      temp.x = (cvs.width/2-(obj.x))*(j/this.discNum*2)+cvs.width/2;
      temp.y = (cvs.height/2-(obj.y))*(j/this.discNum*2)+cvs.height/2;
      if (this.t == 0) {
        temp.dia = (Math.pow(Math.abs(10*(j/this.discNum)),2)*3)+110+(Math.random()*100-100);
        temp.hue = Math.round(Math.random()*360);
        this.discs[i] = temp;
      }
      else {
        this.discs[i].x = temp.x+center.x-window.scrollX;
        this.discs[i].y = temp.y+center.y-window.scrollY;
      }
    }
    this.t += 1;
    this.draw(obj);
  }
}

/* TOOLS */

    function degreesToRadians(degrees) {
        return degrees * (Math.PI / 180);
    }

    function getMousePos(cvs, evt) {
      var rect = cvs.getBoundingClientRect();
      var mpos = {
        x: evt.clientX - rect.left-center.x+window.scrollX,
        y: evt.clientY - rect.top-center.y+window.scrollY
      }
      return {
        x: mpos.x, y: mpos.y
      };
    }

    function getTargetPos(obj) {
      if(!obj.length){return {x: 0, y: 0};}
      var adminbar=parseInt(jQuery('html').css('margin-top'));
      var pos = jQuery(obj).offset(); var w = jQuery(obj).outerWidth(); var h = jQuery(obj).outerHeight();
      pos = { 
        x: ((pos.left+(w/2)))-(cvs.width/2), 
        y: ((pos.top-(h/2)))+adminbar
      };
      return {
        x: pos.x/2, y: pos.y/2
      };
    }

    function coordsToPercent(coordX,coordY){
        var width = cvs.width; var height = cvs.height;
        var percentX = (coordX / width/2) * 100;
        var percentY = (coordY / height/2) * 100;
        return { x: percentX, y: yPercent };
    };

    function percentToCoords(percentX, percentY) {
        var width = cvs.width; var height = cvs.height;
        let canvasX = (percentX / 100) * width;
        let canvasY = (percentY / 100) * height;
        return { x: canvasX, y: canvasY };
    }

    function scalePoint(point, oldWidth, oldHeight) {
        let newWidth = jQuery(document).width();
        let newHeight = jQuery(document).height();
        if (oldWidth === 0 || oldHeight === 0) {
            return { x: 0, y: 0 };
        }
        let scaleX = newWidth / oldWidth;
        let scaleY = newHeight / oldHeight;

        return {
            x: point.x * scaleX,
            y: point.y * scaleY
        };
    }