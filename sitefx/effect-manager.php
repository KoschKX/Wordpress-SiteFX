<?php

class SiteFX_Effect_Manager {
    
    private $effects_dir;
    private $available_effects = [];
    private $active_effects = [];
    
    public function __construct() {
        $this->effects_dir = plugin_dir_path(__FILE__) . 'effects/';
        $this->load_available_effects();
        $this->load_active_effects();
    }
    
    /**
     * Scan effects directory and load available effects
     */
    private function load_available_effects() {
        if (!is_dir($this->effects_dir)) {
            return;
        }
        
        $effect_folders = scandir($this->effects_dir);
        
        foreach ($effect_folders as $folder) {
            if ($folder === '.' || $folder === '..') {
                continue;
            }
            
            $effect_path = $this->effects_dir . $folder;
            $config_file = $effect_path . '/config.json';
            
            if (is_dir($effect_path) && file_exists($config_file)) {
                $config = json_decode(file_get_contents($config_file), true);
                
                if ($config && isset($config['name'])) {
                    $config['id'] = $folder;
                    $config['path'] = $effect_path;
                    $this->available_effects[$folder] = $config;
                }
            }
        }
    }
    
    /**
     * Load active effects from WordPress options
     */
    private function load_active_effects() {
        $this->active_effects = get_option('sitefx_active_effects', []);
    }
    
    /**
     * Get all available effects
     */
    public function get_available_effects() {
        return $this->available_effects;
    }
    
    /**
     * Get active effects
     */
    public function get_active_effects() {
        return $this->active_effects;
    }
    
    /**
     * Get the effects directory path
     */
    public function get_effects_dir() {
        return $this->effects_dir;
    }
    
    /**
     * Get effect configuration by ID
     */
    public function get_effect_config($effect_id) {
        return isset($this->available_effects[$effect_id]) ? $this->available_effects[$effect_id] : null;
    }
    
    /**
     * Enable an effect
     */
    public function enable_effect($effect_id) {
        if (isset($this->available_effects[$effect_id])) {
            if (!in_array($effect_id, $this->active_effects)) {
                $this->active_effects[] = $effect_id;
                update_option('sitefx_active_effects', $this->active_effects);
            }
            return true;
        }
        return false;
    }
    
    /**
     * Disable an effect
     */
    public function disable_effect($effect_id) {
        $key = array_search($effect_id, $this->active_effects);
        if ($key !== false) {
            unset($this->active_effects[$key]);
            $this->active_effects = array_values($this->active_effects);
            update_option('sitefx_active_effects', $this->active_effects);
            return true;
        }
        return false;
    }
    
    /**
     * Load scripts and styles for active effects
     */
    public function enqueue_active_effects() {

        ?>
            <script>
            window.sitefx_plugin_url = '<?php echo plugin_dir_url(__FILE__); ?>';
            </script>
        <?php

        $all_effects_opts = [];
        foreach ($this->available_effects as $effect_id => $effect) {
            $settings = get_option('sitefx_' . $effect_id . '_settings', $effect['settings']);
            if (!$settings || !is_array($settings)) {
                $settings = $effect['settings'];
            } else {
                $settings = array_merge($effect['settings'], $settings);
            }
            $formatted_settings = [];
            foreach ($settings as $key => $value) {
                $formatted_settings[$effect_id . '_' . $key] = $value;
                $formatted_settings[$key] = $value;
            }
            // Mark enabled if active
            $active_effects = get_option('sitefx_active_effects', []);
            $is_enabled = in_array($effect_id, $active_effects);
            $formatted_settings['enabled'] = $is_enabled;
            $formatted_settings[$effect_id . '_enabled'] = $is_enabled;
            $all_effects_opts[$effect_id] = $formatted_settings;
        }

        // Enqueue main loader and localize all effect options in one JS object
        wp_enqueue_script(
            'sitefx-main',
            plugin_dir_url(__FILE__) . 'js/sitefx.js',
            array('jquery'),
            null,
            true
        );
        wp_localize_script('sitefx-main', 'sitefx_options', $all_effects_opts);
        wp_enqueue_style('sitefx-admin-style', plugin_dir_url(__FILE__) . 'css/sitefx.css');

        // Enqueue scripts and styles for active effects only, making sure they depend on 'sitefx-main'
        $active_effects = get_option('sitefx_active_effects', []);
        foreach ($active_effects as $effect_id) {
            if (isset($this->available_effects[$effect_id])) {
                $effect = $this->available_effects[$effect_id];
                $effect_url = plugin_dir_url(__FILE__) . 'effects/' . $effect_id . '/';
                $js_file = $this->effects_dir . $effect_id . '/script.js';
                if (file_exists($js_file)) {
                    wp_enqueue_script(
                        'sitefx-' . $effect_id,
                        $effect_url . 'script.js',
                        array('sitefx-main','jquery','gl-lib','gl-geometryutils-script','gl-objloaderfaces-script'),
                        $effect['version'],
                        true
                    );
                }
                $css_file = $this->effects_dir . $effect_id . '/style.css';
                if (file_exists($css_file)) {
                    wp_enqueue_style(
                        'sitefx-' . $effect_id . '-style',
                        $effect_url . 'style.css',
                        [],
                        $effect['version']
                    );
                }
            }
        }
    }
    
    /**
     * Get effect settings
     */
    public function get_effect_settings($effect_id) {
        if (isset($this->available_effects[$effect_id])) {
            return get_option('sitefx_' . $effect_id . '_settings', $this->available_effects[$effect_id]['settings']);
        }
        return false;
    }
    
    /**
     * Update effect settings
     */
    public function update_effect_settings($effect_id, $settings) {
        if (isset($this->available_effects[$effect_id])) {
            update_option('sitefx_' . $effect_id . '_settings', $settings);
            return true;
        }
        return false;
    }
    
    /**
     * Get effect by ID
     */
    public function get_effect($effect_id) {
        return isset($this->available_effects[$effect_id]) ? $this->available_effects[$effect_id] : false;
    }
}

// Initialize the effect manager
global $sitefx_effect_manager;
$sitefx_effect_manager = new SiteFX_Effect_Manager();
