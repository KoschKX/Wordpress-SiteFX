<?php  

	function sitefx_setup(){
		add_action( 'wp_enqueue_scripts', function() {
			global $sitefx_effects, $sitefx_options, $sitefx_prefix;

			// global $user;
			// $user = wp_get_current_user();
			// $user_id = get_current_user_id();

			$resfolder=plugin_dir_url( __FILE__ );

			/* ADMIN */

			wp_enqueue_script('sitefx-script', $resfolder.'/js/sitefx.js', array('jquery'), '', true);
	    	wp_localize_script('sitefx-script', 'sitefxScript', array(
		        'pluginsUrl' => plugin_dir_url( __FILE__ ),
		    ));

	    	/* FX */

		    	foreach($sitefx_effects as $effect){
					$effect_enabled=get_option('sitefx_'.$effect.'_enabled');
			    	if($effect_enabled=='true'){
			    		wp_enqueue_style('sitefx-'.$effect.'-style', $resfolder. '/css/fx/'.$effect.'.css');
			    		wp_enqueue_script('sitefx-'.$effect.'-script', $resfolder.'/js/fx/'.$effect.'.js', array('jquery'), '', true);
				    	wp_localize_script('sitefx-'.$effect.'-script', 'sitefx_'.$effect.'_vars', array(
				    		'resfolder' => $resfolder,
				    	));
					    $effect_options=sitefx_get_options($effect);
					    wp_localize_script('sitefx-'.$effect.'-script', 'sitefx_'.$effect.'_opts', $effect_options);
			    	}
		    	}

		});

		
	}
	
	