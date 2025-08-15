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

		sitefx_register_admin_page();

		sitefx_register_settings();

		sitefx_setup();
		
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

