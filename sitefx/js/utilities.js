// SiteFX Utilities
// Generic options handler for effects

window.sitefx_listeners = [];
window.sitefx_timeouts = [];
window.sitefx_intervals = [];

function sitefx_apply_options(opts, mapping, cssPrefix = '') {
    if (typeof opts !== 'object') return;
    Object.keys(mapping).forEach(key => {
        if (opts[key] !== undefined) {
            let target = mapping[key];
            if (typeof target === 'function') {
                target(opts[key]);
            } else if (typeof target === 'string') {
                document.documentElement.style.setProperty(cssPrefix + target, opts[key]);
            }
        }
    });
}

// Global options storage
window.sitefx_options_data = window.sitefx_options_data || {};

// Generic getter for effect options
function sitefx_options(effect, key) {
    if (!window.sitefx_options_data[effect]) return undefined;
    return window.sitefx_options_data[effect][key];
}


function sitefx_parse_selectors(val) {
    if (typeof val === 'string') {
    return val.split(',').map(s => s.trim()).filter(Boolean);
    } else if (Array.isArray(val)) {
    return val;
    }
    return [];
}

// Generic page check utility
function sitefx_check_pages(effect) {
    var opts = window.sitefx_options_data[effect] || {};
    var pages = opts['pages'] || opts[effect + '_pages'] || '*';
    var bodyClass = document.body.className;
    if (typeof pages === 'string') pages = pages.split(',');
    for (let i = 0; i < pages.length; i++) {
        let page = pages[i].trim();
        if (page === '*' || bodyClass.indexOf(page) !== -1) return true;
    }
    return false;
}

// Add other shared utility functions below as needed

/**
 * Generic debounce function
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in ms
 * @returns {Function} Debounced function
 */
function sitefx_debounce(fn, delay) {
    let timer = null;
    return function(...args) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
            fn.apply(this, args);
        }, delay);
    };
}

/**
 * Standardized function to apply effect options to CSS variables and handle mask logic
 * @param {object} opts - Effect options object
 * @param {string} prefix - CSS variable prefix (e.g. 'leaves_')
 * @param {object} config - Optional config for keys (e.g. mask, zindex)
 */
function sitefx_standard_options(effect, config = {}) {
    // effect: string (effect name/id)
    // config: optional object for callbacks (e.g. setFramerate)
    var opts = (window.sitefx_options && window.sitefx_options[effect]) || {};
    var prefix = effect + '_';
    const docElem = document.documentElement;

    // Opacity
    if (opts[prefix + 'opacity'] !== undefined) {
        let opacity = parseFloat(opts[prefix + 'opacity']) * 0.01;
        docElem.style.setProperty('--' + prefix + 'opacity', opacity);
    }

    // Blend mode
    if (opts[prefix + 'blendmode'] !== undefined) {
        let blendmode = opts[prefix + 'blendmode'];
        if (blendmode && blendmode.indexOf(':')) {
            blendmode = blendmode.split(':')[0];
        }
        // Safari fix
        if (blendmode == 'soft-light' && jQuery('body').attr('data-browser') == 'safari') {
            blendmode = 'lighten';
            let opacity = parseFloat(opts[prefix + 'opacity']) * 0.01;
            docElem.style.setProperty('--' + prefix + 'opacity', Math.min(opacity * 0.1, 1));
        }
        docElem.style.setProperty('--' + prefix + 'blendmode', blendmode);
    }

    // Mask logic
    let maskid = opts[prefix + 'mask_id'];
    if (maskid) {
        let maskobj = jQuery(maskid);
        if (maskobj.length) {
            docElem.style.setProperty('--' + prefix + 'maskimage', maskobj.css('mask-image'));
            docElem.style.setProperty('--' + prefix + 'maskrepeat', maskobj.css('mask-repeat'));
            docElem.style.setProperty('--' + prefix + 'maskposition', maskobj.css('mask-position'));
            docElem.style.setProperty('--' + prefix + 'masksize', maskobj.css('mask-size'));
        }
    }

    // Z-index
    let zkey = config.zindex || (prefix + 'zindex');
    if (opts[zkey] !== undefined) {
        let zindex = parseInt(opts[zkey]);
        docElem.style.setProperty('--' + prefix + 'zindex', zindex);
    }

    // Framerate
    if (opts['framerate'] !== undefined && typeof config.setFramerate === 'function') {
        let targetFPS = parseInt(opts['framerate']);
        config.setFramerate(targetFPS);
    }
}


function site_fx_listener(effect_id, target, event, handler) {
    if (window.sitefx_listeners && window.sitefx_listeners.length) {
        window.sitefx_listeners = window.sitefx_listeners.filter(l => {
            if (l.effect_id === effect_id && l.target === target && l.event === event) {
                l.target.removeEventListener(l.event, l.handler);
                return false;
            }
            return true;
        });
    }
    target.addEventListener(event, handler);
    window.sitefx_listeners.push({ effect_id, target, event, handler });
}

function checkEnabled(effect) {
    let opts = (window.sitefx_options && window.sitefx_options[effect]) || {};
    return opts['enabled'];
}

function fitCanvas(id,canvas, camera=null, callback){
    if( window.sitefx_timeouts[id] ){ clearTimeout(window.sitefx_timeouts[id]); }
    window.sitefx_timeouts[id] = setTimeout(() => {
        if (canvas) {
            canvas.setSize(window.innerWidth, window.innerHeight);
            if(camera){
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
            }
        }
        if (typeof callback === 'function') callback();
    }, 300);
}
