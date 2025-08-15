<?php  
			
	$sitefx_effects=[
		'fog',
		'frost',
		'shake',
		'leaves',
		'wisps'
	];

	$sitefx_blend_modes=[
		'color','color-burn',
		'color-dodge','darken',
		'difference','exclusion',
		'hard-light','hue',
		'lighten',
		'luminosity',
		'multiply',
		'normal',
		'overlay',
		'plus-lighter',
		'saturation',
		'screen',
		'soft-light'
	];
	$sitefx_blend_modes_str=implode(',',$sitefx_blend_modes);

	$sitefx_prefix = 'sitefx_';
    $sitefx_options = [
        'fog|enabled|Enabled|checkbox|true',
        'fog|opacity|Opacity|range|66',
        'fog|blendmode|Blend Mode|select:'.$sitefx_blend_modes_str.'|soft-light',
        'fog|mask_id|Mask ID|text|none',
        'fog|zindex|Layer|number:0,999|1',
        'fog|pages|Pages<br />(Separated by comma)|text|*',

        'frost|enabled|Enabled|checkbox|true',
        'frost|opacity|Opacity|range|4',
        'frost|blendmode|Blend Mode|select:'.$sitefx_blend_modes_str.'|screen',
        'frost|mask_id|Mask ID|text|none',
        'frost|zindex|Layer|number:0,999|0',
        'frost|pages|Pages<br />(Separated by comma)|text|home',

        'shake|enabled|Enabled|checkbox|true',
        'shake|opacity|Opacity|range|33',
        'shake|blendmode|Blend Mode|select:'.$sitefx_blend_modes_str.'|normal',
        'shake|mask_id|Mask ID|text|#bg',
        'shake|zindex|Layer|number:0,999|0',
        'shake|pages|Pages:<br />(Separated by comma)|text|home',

        'leaves|enabled|Enabled|checkbox|true',
        'leaves|opacity|Opacity|range|33',
        'leaves|blendmode|Blend Mode|select:'.$sitefx_blend_modes_str.'|multiply',
        'leaves|mask_id|Mask ID|text|none',
        'leaves|size_small|Size (Small)|number|5',
        'leaves|size_large|Size (Large)|number|10',
        'leaves|fall_slow|Fall Speed (Slow)|range|25',
        'leaves|fall_fast|Fall Speed (Fast)|range|50',
        'leaves|sway_slow|Sway Speed (Slow)|range|10',
        'leaves|sway_fast|Sway Speed (Fast)|range|50',
        'leaves|flip_slow|Flip Speed (Slow)|range|15',
        'leaves|flip_fast|Flip Speed (Fast)|range|100',
        'leaves|rotation_fast| Rotation Speed (Slow)|range|15',
        'leaves|rotation_slow| Rotation Speed (Fast)|range|75',
        'leaves|count|Count|number|30',
        'leaves|update_interval|Update Interval|number|50',
        'leaves|zindex|Layer|number:0,999|0',
        'leaves|pages|Pages<br />(Separated by comma)|text|home',

        'wisps|enabled|Enabled|checkbox|true',
        'wisps|opacity|Opacity|range|33',
        'wisps|blendmode|Blend Mode|select:'.$sitefx_blend_modes_str.'|screen',
        'wisps|mask_id|Mask ID|text|#bg',
        'wisps|color_a|Color A|color|#658a90',
        'wisps|color_b|Color B|color|#658a90',
        'wisps|color_c|Color C|color|#00ff00',
        'wisps|color_opacity|Static Opacity|range|66',
        'wisps|color_falloff|Static Falloff|range|25',
        'wisps|glow_a|Glow A|color|#ff0000',
        'wisps|glow_b|Glow B|color|#ff0000',
        'wisps|glow_c|Glow C|color|#ff0000',
        'wisps|glow_opacity|Glow Opacity|range|100',
        'wisps|glow_falloff|Glow Falloff|range|50',
        'wisps|glow_target|Glow Target<br />(Separated by comma)|text|ul li a',
        'wisps|glow_target_mobile|Gloat Target (Mobile)<br />(Separated by comma)|text|body.mobile,body[data-mobile=true]',
        'wisps|glow_duration|Glow Duration|number|500',
        'wisps|count|Count|number|100',
        'wisps|update_interval|Update Interval|number|50',
        'wisps|zindex|Layer|number:0,999|0',
        'wisps|pages|Pages<br />(Separated by comma)|text|home',
    ];

	function sitefx_add_options(){
		global $sitefx_options, $sitefx_prefix;
		foreach ($sitefx_options as $option) {
			$gp=sitefx_get_option_group($option);
			$op=sitefx_get_option_name($option);
			$df=sitefx_get_option_default($option);
	        register_setting('sitefx-options',$sitefx_prefix.$gp.'_'.$op, array('type' => 'string', 'show_in_rest' => true, 'sanitize_callback' => 'sanitize_text_field',));
	        if($df=='none'){$df=='';}
	        add_option($sitefx_prefix.$gp.'_'.$op, $df);
	    }
	}
	  
	function sitefx_register_settings(){
		add_action( 'admin_init', 'sitefx_add_options');
		add_action( 'rest_api_init', 'sitefx_add_options' );
	}

	function sitefx_update_settings() {
		global $sitefx_options, $sitefx_prefix;
	    foreach ($sitefx_options as $option) {
	    	$gp=sitefx_get_option_group($option);
	    	$op=sitefx_get_option_name($option);
	        if(isset($_POST[$sitefx_prefix.$gp.'_'.$op])){
	     		update_option($sitefx_prefix.$gp.'_'.$op, $_POST[$sitefx_prefix.$gp.'_'.$op]);
	    	}
	    }
    	wp_send_json_success('Settings saved!');
	}

	function sitefx_reset_settings(){
		global $sitefx_options, $sitefx_prefix;
		foreach ($sitefx_options as $option) {
			$gp=sitefx_get_option_group($option);
			$op=sitefx_get_option_name($option);
			$df=sitefx_get_option_default($option);
	        update_option($sitefx_prefix.$gp.'_'.$op, $df);
	    }
	    wp_send_json_success('Settings reset!');
	}


	function sitefx_get_option_group($option){
		return explode("|", $option)[0];
	}
	function sitefx_get_option_name($option){
		return explode("|", $option)[1];
	}
	function sitefx_get_option_label($option){
		return explode("|", $option)[2];
	}
	function sitefx_get_option_type($option){
		return explode("|", $option)[3];
	}
	function sitefx_get_option_default($option){
		return explode("|", $option)[4];
	}

	function sitefx_get_options($pfx){
		global $sitefx_options, $sitefx_prefix;
		$out_options=[];
		foreach ($sitefx_options as $index => $option) {
			$gp=sitefx_get_option_group($option);
		    $op=sitefx_get_option_name($option);
		    if($gp==$pfx){
		    	$out_options[$gp.'_'.$op]=get_option($sitefx_prefix.$gp.'_'.$op);
		    }
	    }
	    return $out_options;
	}

	add_action('wp_ajax_sitefx_reset_settings', 'sitefx_reset_settings');
	add_action('wp_ajax_sitefx_update_settings', 'sitefx_update_settings');
	add_action('wp_ajax_nopriv_save_sitefx_update_settings', 'sitefx_update_settings');