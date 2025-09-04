
var sitefx_lensflare_cvs, sitefx_lensflare_ctx, sitefx_lensflare_mousePos, sitefx_lensflare_observer;
var sitefx_lensflare_opacity = 0.5;
var sitefx_lensflare_single = false;
var sitefx_lensflare_usemouse = false;
var sitefx_lensflare_target;
var sitefx_lensflare_tposition = {x: 0, y: 0};
var sitefx_lensflare_start = {x: 0, y: 0};
var sitefx_lensflare_center = {x: 0, y: 0};
var sitefx_lensflare_end = {x: 0, y: 0};
var sitefx_lensflare_duration = 0;

jQuery(document).ready(function() {
  if (!sitefx_lensflare_check_pages()) { return; }
  sitefx_lensflare_create();
  sitefx_lensflare_options();
});

jQuery(window).on('resize', function() {
   sitefx_lensflare_fit_canvas();
});

function sitefx_lensflare_check_pages() {
  if (typeof sitefx_lensflare_opts === 'undefined' || !sitefx_lensflare_opts.enabled) return false;
  let pages = (sitefx_lensflare_opts.lensflare_pages || '*').split(',');
  let found = false;
  pages.forEach(function(page) {
    if (page === '*' || jQuery('body').hasClass(page)) { found = true; }
  });
  return found;
}

function sitefx_lensflare_create() {
  if (jQuery('#lensflare').length) return;
  jQuery('body').append('<div id="lensflare" style="pointer-events: none;"></div>');
  jQuery('#lensflare').append('<canvas />');
  sitefx_lensflare_cvs = jQuery('#lensflare canvas')[0];
  sitefx_lensflare_ctx = sitefx_lensflare_cvs.getContext('2d');
}

function sitefx_lensflare_options() {
  // If disabled, remove the effect and reset variables
  if (typeof sitefx_lensflare_opts !== 'undefined' && !sitefx_lensflare_opts.enabled) {
    jQuery('#lensflare').remove();
    sitefx_lensflare_cvs = null;
    sitefx_lensflare_ctx = null;
    sitefx_lensflare_target = null;
    sitefx_lensflare_observer = null;
    return;
  }
  if (jQuery('#lensflare').length == 0) return;
  setTimeout(function() {
    let options = sitefx_lensflare_opts;
    let opacity = parseFloat(options.lensflare_opacity) || 0.5;
    sitefx_lensflare_opacity = opacity;
    let zindex = parseInt(options.lensflare_zindex) || 3;
    let mouse = options.lensflare_mouse ? '1' : '0';
    let duration = parseInt(options.lensflare_duration) || 3000;
    let center_x = options.lensflare_center_x || '50%';
    let center_y = options.lensflare_center_y || '50%';
    let start_x = options.lensflare_start_x || '0%';
    let start_y = options.lensflare_start_y || '0%';
    let end_x = options.lensflare_end_x || '100%';
    let end_y = options.lensflare_end_y || '100%';
    let target = options.lensflare_target || '';

    let $lensflare = jQuery('#lensflare');
    $lensflare.attr('data-center-x', center_x);
    $lensflare.attr('data-center-y', center_y);
    $lensflare.attr('data-start-x', start_x);
    $lensflare.attr('data-start-y', start_y);
    $lensflare.attr('data-end-x', end_x);
    $lensflare.attr('data-end-y', end_y);
    $lensflare.attr('data-duration', duration);
    $lensflare.attr('data-mouse', mouse);
    $lensflare.attr('data-target', target);
    $lensflare.css('z-index', zindex);
    $lensflare.css('opacity', opacity);
    $lensflare.css('pointer-events', 'none');

    sitefx_lensflare_fit_canvas();
    sitefx_lensflare_get_values();
    sitefx_lensflare_init();
  }, 0);
}

function sitefx_lensflare_fit_canvas() {
  if (sitefx_lensflare_cvs) {
    var oldWidth = sitefx_lensflare_cvs.width;
    var oldHeight = sitefx_lensflare_cvs.height;
    var width = jQuery(document).width();
    var height = jQuery(document).height();
    sitefx_lensflare_cvs.width = width;
    sitefx_lensflare_cvs.height = height;
    jQuery('#lensflare canvas').attr('width', width);
    jQuery('#lensflare canvas').attr('height', height);
    // Set center after canvas is sized, using percent from data attributes
    var center_x = jQuery('#lensflare').attr('data-center-x') || '50%';
    var center_y = jQuery('#lensflare').attr('data-center-y') || '50%';
    sitefx_lensflare_center.x = sitefx_lensflare_parsePercent(center_x, 'x');
    sitefx_lensflare_center.y = sitefx_lensflare_parsePercent(center_y, 'y');
    sitefx_lensflare_get_values();
  }
}

function sitefx_lensflare_init() {
  var fire = new flare('screen');
  sitefx_lensflare_wait_for_anim(fire);
  jQuery(document).off('mousemove.sitefx_lensflare').on('mousemove.sitefx_lensflare', function(e) {
    if (jQuery('#lensflare').attr('data-mouse') == '1') {
      sitefx_lensflare_mousePos = sitefx_lensflare_getMousePos(sitefx_lensflare_cvs, e);
      fire.update(sitefx_lensflare_mousePos);
    }
  });
  jQuery(window).off('scroll.sitefx_lensflare').on('scroll.sitefx_lensflare', function() {
    fire.update(sitefx_lensflare_center);
  });
}

function sitefx_lensflare_get_values() {
  sitefx_lensflare_target = undefined;
  sitefx_lensflare_tposition = {x: 0, y: 0};
  sitefx_lensflare_start = {x: 0, y: 0};
  // Do NOT reset sitefx_lensflare_center here
  sitefx_lensflare_end = {x: 0, y: 0};
  sitefx_lensflare_duration = 0;

  let trg = jQuery('#lensflare').attr('data-target');
  if (jQuery(trg).length) {
    sitefx_lensflare_target = jQuery(trg).eq(0);
    sitefx_lensflare_tposition = sitefx_lensflare_getTargetPos(sitefx_lensflare_target);
  }

  let strtx = jQuery('#lensflare').attr('data-start-x');
  let strty = jQuery('#lensflare').attr('data-start-y');
  let cenx = jQuery('#lensflare').attr('data-center-x');
  let ceny = jQuery('#lensflare').attr('data-center-y');
  if (sitefx_lensflare_target) {
    cenx = sitefx_lensflare_tposition.x + sitefx_lensflare_parsePercent(cenx, 'x', true);
    ceny = sitefx_lensflare_tposition.y + sitefx_lensflare_parsePercent(ceny, 'y', true);
  }
  let endx = jQuery('#lensflare').attr('data-end-x');
  let endy = jQuery('#lensflare').attr('data-end-y');
  let dur = jQuery('#lensflare').attr('data-duration');
  let mouse = parseInt(jQuery('#lensflare').attr('data-mouse'));

  if (cenx) { sitefx_lensflare_center.x = sitefx_lensflare_parsePercent(cenx, 'x'); }
  if (ceny) { sitefx_lensflare_center.y = sitefx_lensflare_parsePercent(ceny, 'y'); }
  if (strtx) { sitefx_lensflare_start.x = sitefx_lensflare_parsePercent(strtx, 'x'); }
  if (strty) { sitefx_lensflare_start.y = sitefx_lensflare_parsePercent(strty, 'y'); }
  if (endx) { sitefx_lensflare_end.x = sitefx_lensflare_parsePercent(endx, 'x'); }
  if (endy) { sitefx_lensflare_end.y = sitefx_lensflare_parsePercent(endy, 'y'); }

  sitefx_lensflare_duration = parseInt(dur);
  sitefx_lensflare_usemouse = mouse;
}

function sitefx_lensflare_parsePercent(num, axis, usetarget) {
  if (num.toString().indexOf('%') !== -1) {
    num = parseFloat(num.replace('%', ''));
    if (usetarget) {
      if (axis == 'x') {
        num = (num / 100) * (jQuery(sitefx_lensflare_target).outerWidth());
      } else {
        num = (num / 100) * (jQuery(sitefx_lensflare_target).outerHeight());
      }
    } else {
      if (axis == 'x') {
        num = ((num - 50) / 100) * sitefx_lensflare_cvs.width;
      } else {
        num = ((num - 50) / 100) * sitefx_lensflare_cvs.height;
      }
    }
  }
  return parseFloat(num);
}

function sitefx_lensflare_wait_for_anim(fire) {
  var obcallback = function(mutationsList, observer) {
    mutationsList.forEach(function(mutation) {
      if (mutation.type === 'attributes') {
        if (jQuery('#lensflare').hasClass('animate')) {
          sitefx_lensflare_animate_flare(fire);
          if (sitefx_lensflare_single) {
            observer.disconnect();
          }
        }
      }
    });
  };
  var obconfig = { attributes: true, childList: false, subtree: false };
  sitefx_lensflare_observer = new MutationObserver(obcallback);
  sitefx_lensflare_observer.observe(jQuery('#lensflare')[0], obconfig);
}

function sitefx_lensflare_animate_flare(fire) {
  if (!sitefx_lensflare_usemouse) {
    jQuery('#lensflare').removeClass('animate');
    jQuery('#lensflare').addClass('animating');
    sitefx_lensflare_fit_canvas();
    let pos = { x: sitefx_lensflare_start.x, y: sitefx_lensflare_start.y };
    let totalDistance = Math.hypot(sitefx_lensflare_end.x - sitefx_lensflare_start.x, sitefx_lensflare_end.y - sitefx_lensflare_start.y);
    let halfwayTriggered = false;
    jQuery('#lensflare').css('opacity', sitefx_lensflare_opacity );
    jQuery({ x: sitefx_lensflare_start.x, y: sitefx_lensflare_start.y }).animate(
      { x: sitefx_lensflare_end.x, y: sitefx_lensflare_end.y },
      {
        duration: sitefx_lensflare_duration,
        easing: 'swing',
        step: function (now, fx) {
          if (fx.prop === 'x') pos.x = now;
          if (fx.prop === 'y') pos.y = now;
          let currentDistance = Math.hypot(pos.x - sitefx_lensflare_start.x, pos.y - sitefx_lensflare_start.y);
          fire.update(pos);
          if (!halfwayTriggered) {
            if (currentDistance >= totalDistance / 2) {
              halfwayTriggered = true;
              jQuery('#lensflare').fadeTo(sitefx_lensflare_duration / 2, 0);
            }
          }
        },
        complete: function () {
          var $lensflare = jQuery('#lensflare');
          $lensflare.removeClass('animating animate');
          $lensflare.stop(true, true).css('opacity', 0);
        }
      }
    );
  }
}

function flare (operation) {
  if(!operation){operation="screen";}
  this.discs = [];
  this.discNum = 9;
  this.t = 0;
  this.draw = function (obj) {
    sitefx_lensflare_ctx.globalCompositeOperation = operation;
    var dist = 1 - 
      Math.sqrt(Math.pow((obj.x-sitefx_lensflare_cvs.width/2),2)+Math.pow((obj.y-sitefx_lensflare_cvs.height/2),2)) /
      Math.sqrt(Math.pow((sitefx_lensflare_cvs.width/2),2)+Math.pow((sitefx_lensflare_cvs.height/2),2));
    if(dist<0||dist>1){return;}
    for (var i = 0; i < this.discs.length; i++) {
      var angle = degreesToRadians(180)*(this.discs[i].x/sitefx_lensflare_cvs.width);
      sitefx_lensflare_ctx.beginPath();
      var hue = this.discs[i].hue;
      var grad = sitefx_lensflare_ctx.createRadialGradient(this.discs[i].x, this.discs[i].y,0,this.discs[i].x, this.discs[i].y,this.discs[i].dia);
      grad.addColorStop(0,"hsla("+hue+",100%,90%,"+0*dist+")");
      grad.addColorStop(0.9,"hsla("+hue+",100%,90%,"+0.15*dist+")");
      grad.addColorStop(1,"hsla("+hue+",100%,90%,0)");
      sitefx_lensflare_ctx.fillStyle = grad;
      sitefx_lensflare_ctx.arc(this.discs[i].x, this.discs[i].y, this.discs[i].dia, 0, Math.PI*2);
      sitefx_lensflare_ctx.closePath();
      sitefx_lensflare_ctx.fill();
      if (i == 0) {
        sitefx_lensflare_ctx.beginPath();
        var grad = sitefx_lensflare_ctx.createRadialGradient(this.discs[i].x, this.discs[i].y,0,this.discs[i].x, this.discs[i].y,this.discs[i].dia*2);
        grad.addColorStop(0,"rgba(200,220,255,"+0.2*dist+")");
        grad.addColorStop(1,"rgba(200,220,255,0)");
        sitefx_lensflare_ctx.fillStyle = grad;
        sitefx_lensflare_ctx.arc(this.discs[i].x, this.discs[i].y, this.discs[i].dia*2, 0, Math.PI*2);
        sitefx_lensflare_ctx.closePath();
        sitefx_lensflare_ctx.fill();

        sitefx_lensflare_ctx.beginPath();
        var ease = function (a,b,t) {
          return (b - a) * (1-Math.pow(t-1,2)) + a;
        }
        var spec = ease((this.discs[i].dia/2.5)/2,(this.discs[i].dia/2.5),dist);
        var sdist = (1-Math.pow(Math.abs(dist-1),3))
        var grad = sitefx_lensflare_ctx.createRadialGradient(this.discs[i].x, this.discs[i].y,0,this.discs[i].x, this.discs[i].y,spec);
        grad.addColorStop(0.2*sdist,"rgba(255,255,255,"+sdist+")");
        grad.addColorStop(0.6,"hsla("+this.discs[i].hue+",100%,75%,"+.3*sdist+")");
        grad.addColorStop(1,"hsla("+this.discs[i].hue+",100%,40%,0)");
        sitefx_lensflare_ctx.fillStyle = grad;
        sitefx_lensflare_ctx.arc(this.discs[i].x, this.discs[i].y, this.discs[i].dia/2.5, 0, Math.PI*2);
        sitefx_lensflare_ctx.closePath();
        sitefx_lensflare_ctx.fill();

        /* CROSS */
        sitefx_lensflare_ctx.save();
        var disc = this.discs[i];
        var cx = disc.x;
        var cy = disc.y;
        var length = disc.dia * (dist*3);
        sitefx_lensflare_ctx.translate(cx, cy);
        sitefx_lensflare_ctx.rotate(angle);
        var grad = sitefx_lensflare_ctx.createLinearGradient(-length / 2, 0, length / 2, 0);
        grad.addColorStop(0, "rgba(240,250,255,0)");
        grad.addColorStop(0.5, "rgba(240,250,255," + 0.4 * dist * dist * dist + ")");
        grad.addColorStop(1, "rgba(240,250,255,0)");
        sitefx_lensflare_ctx.fillStyle = grad;
        sitefx_lensflare_ctx.fillRect(-length / 2, -2, length, 4);
        sitefx_lensflare_ctx.restore(); 

        sitefx_lensflare_ctx.save();
        var disc = this.discs[i];
        var cx = disc.x;
        var cy = disc.y;
        var length = disc.dia * (dist*3);
        sitefx_lensflare_ctx.translate(cx, cy);
        sitefx_lensflare_ctx.rotate(angle+degreesToRadians(90));
        var grad = sitefx_lensflare_ctx.createLinearGradient(-length / 2, 0, length / 2, 0);
        grad.addColorStop(0, "rgba(240,250,255,0)");
        grad.addColorStop(0.5, "rgba(240,250,255," + 0.4 * dist * dist * dist + ")");
        grad.addColorStop(1, "rgba(240,250,255,0)");
        sitefx_lensflare_ctx.fillStyle = grad;
        sitefx_lensflare_ctx.fillRect(-length / 2, -2, length, 4);
        sitefx_lensflare_ctx.restore(); 
      }
    }
  };

  this.update = function (obj) {
    sitefx_lensflare_ctx.clearRect(0,0,sitefx_lensflare_cvs.width,sitefx_lensflare_cvs.height);
    for (var i = 0; i <= this.discNum; i++) {
      var temp = {};
      var j = i - this.discNum / 2;
      temp.x = (sitefx_lensflare_cvs.width/2-(obj.x))*(j/this.discNum*2)+sitefx_lensflare_cvs.width/2;
      temp.y = (sitefx_lensflare_cvs.height/2-(obj.y))*(j/this.discNum*2)+sitefx_lensflare_cvs.height/2;
      if (this.t == 0) {
        temp.dia = (Math.pow(Math.abs(10*(j/this.discNum)),2)*3)+110+(Math.random()*100-100);
        temp.hue = Math.round(Math.random()*360);
        this.discs[i] = temp;
      }
      else {
        this.discs[i].x = temp.x+sitefx_lensflare_center.x-window.scrollX;
        this.discs[i].y = temp.y+sitefx_lensflare_center.y-window.scrollY;
      }
    }
    this.t += 1;
    this.draw(obj);
  }
}

function degreesToRadians(degrees) {
  return degrees * (Math.PI / 180);
}

function sitefx_lensflare_getMousePos(cvs, evt) {
  var rect = cvs.getBoundingClientRect();
  var mpos = {
    x: evt.clientX - rect.left - sitefx_lensflare_center.x + window.scrollX,
    y: evt.clientY - rect.top - sitefx_lensflare_center.y + window.scrollY
  };
  return { x: mpos.x, y: mpos.y };
}

function sitefx_lensflare_getTargetPos(obj) {
  if (!obj.length) { return { x: 0, y: 0 }; }
  var adminbar = parseInt(jQuery('html').css('margin-top'));
  var pos = jQuery(obj).offset();
  var w = jQuery(obj).outerWidth();
  var h = jQuery(obj).outerHeight();
  pos = {
    x: ((pos.left + (w / 2)) - (sitefx_lensflare_cvs.width / 2)),
    y: ((pos.top - (h / 2)) + adminbar)
  };
  return { x: pos.x / 2, y: pos.y / 2 };
}

function sitefx_lensflare_scalePoint(point, oldWidth, oldHeight) {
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

window.triggerLensflare = function() {
  var $lensflare = jQuery('#lensflare');
  if (!$lensflare.length) {
    // Re-create lens flare if missing
    if (typeof sitefx_lensflare_create === 'function') {
      sitefx_lensflare_create();
      if (typeof sitefx_lensflare_options === 'function') {
        sitefx_lensflare_options();
      }
      $lensflare = jQuery('#lensflare');
    }
  }
  if ($lensflare.length) {
    $lensflare.removeClass('animate animating');
    void $lensflare[0].offsetWidth; // Force reflow for restart
    $lensflare.addClass('animate');
    return true;
  }
  return false;
}