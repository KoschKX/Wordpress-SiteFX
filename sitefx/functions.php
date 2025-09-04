<?php

if ( ! function_exists( 'sitefx_bootstrap' ) ) {

	/**
	 * Initialize the plugin.
	 */

	function sitefx_settings_page(){
		require __DIR__ . '/pages/admin.php';
	}

	function sitefx_bootstrap() {

		load_plugin_textdomain( 'sitefx', false, __DIR__ . '/languages' );

		// sitefx_register_admin_page(); // Disabled - using admin-effects.php instead

		add_action('wp_enqueue_scripts', 'sitefx_enqueue_dependencies');

		sitefx_setup();
		
		

		// Initialize modular effects system
		add_action('wp_enqueue_scripts', 'sitefx_enqueue_modular_effects');
		
	}
}


if ( ! function_exists( 'sitefx_register_admin_page' ) ) {

	/**
	 * Register the admin page.
	 */
	function sitefx_register_admin_page() {
		add_action("admin_menu", "sitefx_options_submenu");
		function sitefx_options_submenu() {
		  add_submenu_page(
		        'options-general.php',
		        'Site FX Settings',
		        esc_html__( 'Site FX', 'sitefx' ),
		        'administrator',
		        'sitefx-options',
		        'sitefx_settings_page');
		}
	}
	
}

if ( ! function_exists( 'wp_body_open' ) ) {

	/**
	 * Add wp_body_open() template tag if it doesn't exist (WP versions less than 5.2).
	 */
	function wp_body_open() {
		/**
		 * Triggered after the opening body tag.
		 *
		 * @since 5.2.0
		 */
		do_action( 'wp_body_open' );
	}
}

/**
 * Enqueue modular dependencies
 */
function sitefx_enqueue_dependencies() {
	$plugin_url = plugin_dir_url(__FILE__);
    wp_enqueue_script('gl-lib', $plugin_url . 'js/lib/three_old/three.special.min.js', array('jquery'), null, true);
    wp_enqueue_script('gl-geometryutils-script', $plugin_url . 'js/lib/three_old/addons/GeometryUtils.min.js', array('gl-lib'), null, true);
    wp_enqueue_script('gl-objloaderfaces-script', $plugin_url . 'js/lib/three_old/addons/OBJLoaderFaces.min.js', array('gl-lib'), null, true);
	wp_enqueue_script('gl-orbitcontrols', $plugin_url . 'js/lib/three_old/addons/OrbitControls.min.js', array('gl-lib'), null, true);
	// wp_enqueue_script('html-canvas', $plugin_url . 'js/lib/html2canvas.min.js', null, true);
	wp_enqueue_script('sitefx-utilities', $plugin_url . 'js/utilities.js', [], null, true);
}

/**
 * Enqueue modular effects
 */
function sitefx_enqueue_modular_effects() {
	global $sitefx_effect_manager;
	
	if ($sitefx_effect_manager) {
		$sitefx_effect_manager->enqueue_active_effects();
	}
}

