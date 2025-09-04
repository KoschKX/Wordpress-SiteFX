

jQuery( document ).ready(function() {
	// Local object to hold preview options for all effects
	window.previewOptions = {...window.adminOptions};

	jQuery('body').addClass('sitefx-admin-loaded');

	jQuery('.sitefx_admin_bg').each(function(){
		jQuery('body').append(jQuery(this));
	});

	// Listen for changes on all effect controls
	jQuery('.effect-control').on('input change', function() {
		var key = jQuery(this).attr('data-key');
		var value;
		switch (jQuery(this).attr('type')) {
			case 'checkbox':
				value = jQuery(this).is(':checked') ? 'true' : 'false';
				break;
			default:
				value = jQuery(this).val();
		}
		previewOptions[key] = value;
		updatePreviewEffect(previewOptions);
	});

	// Save only when submit is clicked
	jQuery('#submit').click(function() {
		save(previewOptions);
		jQuery("#kosch_message").html('');
		jQuery("#loader").html('Performing. . .');
		toggleLoading(true);
	});

	jQuery('#reset').click(function() {
		if (confirm("Are you sure?")) {
			jQuery("#kosch_message").html('');
			jQuery("#loader").html('Performing. . .');
			toggleLoading(true);
			reset();
		}
	});

	if(typeof jQuery('.sitefx #main').attr('style') !== 'undefined' && jQuery('.sitefx #main').attr('style') !== false){
		jQuery('.sitefx #main').attr('style',jQuery('.sitefx #main').attr('style').replace('visibility:hidden;',''));
	}
	jQuery('.sitefx #main').addClass('initialized');
});

function reset(){

	var data = new Object();
	data['action'] = 'sitefx_reset_settings';

	jQuery.ajax({
	    url: ajaxurl,
	    type: "POST",
	    data: data,
	    success: function(response) {
	        if (response.success) {
	            jQuery("#kosch_message").html('<div class="message success">'+ response.data +'</div>');
	            location.reload();
	        } else {
	            jQuery("#kosch_message").html('<div class="message error">Error: ' + response.data + '</div>');
	            console.error('Something went wrong:', response.data);
	        }
	        toggleLoading(false);
	    },
	    error: function(xhr, status, error) {
	        jQuery("#kosch_message").html('<div class="message error">Error: ' + error + '</div>');
	        console.error('AJAX error:', error);  
	        console.error('AJAX status:', status);  
	        console.error('AJAX xhr:', xhr); 
	        toggleLoading(false);
	    }
	});
}

function save(options){
	var data = new Object();
	data['action'] = 'sitefx_update_settings';
	Object.keys(options).forEach(key => {
		data[key] = options[key];
	});
	console.log(data);
	jQuery.ajax({
		url: ajaxurl,
		type: "POST",
		data: data,
		success: function(response) {
			if (response.success) {
				jQuery("#kosch_message").html('<div class="message success">'+ response.data +'</div>');
			} else {
				jQuery("#kosch_message").html('<div class="message error">Error: ' + response.data + '</div>');
				console.error('Something went wrong:', response.data);
			}
			toggleLoading(false);
		},
		error: function(xhr, status, error) {
			jQuery("#kosch_message").html('<div class="message error">Error: ' + error + '</div>');
			console.error('AJAX error:', error);  
			console.error('AJAX status:', status);  
			console.error('AJAX xhr:', xhr); 
			toggleLoading(false);
		}
	});
}
// This function should be implemented for each effect to update the preview
function updatePreviewEffect(options) {
	// Leaves effect
	if (typeof SitefxLeaves !== 'undefined' && jQuery('#sitefx_leaves').length) {
		if (options.enabled === false || options.enabled === 'false') {
			SitefxLeaves.stop && SitefxLeaves.stop();
			jQuery('#sitefx_leaves').hide();
		} else {
			jQuery('#sitefx_leaves').show();
			SitefxLeaves.options = options;
			SitefxLeaves.animate && SitefxLeaves.animate();
		}
	}
	// Frost effect
	if (typeof SitefxFrost !== 'undefined' && jQuery('#sitefx_frost').length) {
		if (options.enabled === false || options.enabled === 'false') {
			SitefxFrost.stop && SitefxFrost.stop();
			jQuery('#sitefx_frost').hide();
		} else {
			jQuery('#sitefx_frost').show();
			SitefxFrost.options = options;
			SitefxFrost.animate && SitefxFrost.animate();
		}
	}
	// Fog effect
	if (typeof SitefxFog !== 'undefined' && jQuery('#sitefx_fog').length) {
		if (options.enabled === false || options.enabled === 'false') {
			SitefxFog.stop && SitefxFog.stop();
			jQuery('#sitefx_fog').hide();
		} else {
			jQuery('#sitefx_fog').show();
			SitefxFog.options = options;
			SitefxFog.animate && SitefxFog.animate();
		}
	}
	// Wisps effect
	if (typeof SitefxWisps !== 'undefined' && jQuery('#sitefx_wisps').length) {
		if (options.enabled === false || options.enabled === 'false') {
			SitefxWisps.stop && SitefxWisps.stop();
			jQuery('#sitefx_wisps').hide();
		} else {
			jQuery('#sitefx_wisps').show();
			SitefxWisps.options = options;
			SitefxWisps.animate && SitefxWisps.animate();
		}
	}
	// Shake effect
	if (typeof SitefxShake !== 'undefined' && jQuery('#sitefx_shake').length) {
		if (options.enabled === false || options.enabled === 'false') {
			SitefxShake.stop && SitefxShake.stop();
			jQuery('#sitefx_shake').hide();
		} else {
			jQuery('#sitefx_shake').show();
			SitefxShake.options = options;
			SitefxShake.animate && SitefxShake.animate();
		}
	}
	// Lensflare effect
	if (typeof SitefxLensflare !== 'undefined' && jQuery('#sitefx_lensflare').length) {
		if (options.enabled === false || options.enabled === 'false') {
			SitefxLensflare.stop && SitefxLensflare.stop();
			jQuery('#sitefx_lensflare').hide();
		} else {
			jQuery('#sitefx_lensflare').show();
			SitefxLensflare.options = options;
			SitefxLensflare.animate && SitefxLensflare.animate();
		}
	}
}

function toggleLoading(toggle){
    if(toggle){
      jQuery("#content_wrap").addClass("loading");
    }else{
      jQuery("#content_wrap").removeClass("loading");
    }
}

function capitalize(word) {
   return jQuery.camelCase("-" + word);
}