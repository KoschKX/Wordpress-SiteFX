<?php  

	function sitefx_setup(){
		global $sitefx_effect_manager;
		
		// Initialize the effect manager
		if (!isset($sitefx_effect_manager)) {
			$sitefx_effect_manager = new SiteFX_Effect_Manager();
		}

		add_action( 'wp_enqueue_scripts', function() {
			global $sitefx_effect_manager;

			// global $user;
			// $user = wp_get_current_user();
			// $user_id = get_current_user_id();

			$resfolder=plugin_dir_url( __FILE__ );

			/* ADMIN */

			wp_enqueue_script('sitefx-script', $resfolder.'/js/sitefx.js', array('jquery'), '', true);
	    	wp_localize_script('sitefx-script', 'sitefxScript', array(
		        'pluginsUrl' => plugin_dir_url( __FILE__ ),
		    ));

			
				
			


	    	/* EFFECTS WILL BE LOADED BY EFFECT MANAGER */

		});

		// Also initialize for admin
		add_action('admin_init', function() {
			global $sitefx_effect_manager;
			if (!isset($sitefx_effect_manager)) {
				$sitefx_effect_manager = new SiteFX_Effect_Manager();
			}
		});
		
	}
	
	