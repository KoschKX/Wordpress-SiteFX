<?php

// Add admin menu for effect management
add_action('admin_menu', 'sitefx_add_effects_menu');

function sitefx_add_effects_menu() {
    add_submenu_page(
        'options-general.php',
        'SiteFX',
        'SiteFX',
        'manage_options',
        'sitefx-effects',
        'sitefx_effects_admin_page'
    );
}

function sitefx_effects_admin_page() {
    // Dynamically load effect modules from config.json

    echo '<div class="sitefx_admin_bg"></div>';

    $effects_dir = __DIR__ . '/effects';
    $effect_dirs = glob($effects_dir . '/*', GLOB_ONLYDIR);
    $available_effects = [];
    foreach ($effect_dirs as $dir) {
        $config_file = $dir . '/config.json';
        if (file_exists($config_file)) {
            $json = file_get_contents($config_file);
            $effect = json_decode($json, true);
            if (is_array($effect) && isset($effect['name'])) {
                // Use folder name as effect ID
                $effect_id = basename($dir);
                $effect['id'] = $effect_id;
                $available_effects[$effect_id] = $effect;

                // Load effect-specific PHP functions if available
                $functions_php = $dir . '/functions.php';
                if (file_exists($functions_php)) {
                    include_once $functions_php;
                    $func = 'sitefx_effect_' . $effect_id . '_init';
                    if (function_exists($func)) {
                        // Call the function when effect is loaded (admin)
                        if (in_array($effect_id, get_option('sitefx_active_effects', []))) {
                            $func();
                        }
                    }
                }
            }
        }
    }

    // Load active effects from options
    $active_effects = get_option('sitefx_active_effects', []);

    // Handle form submissions
    if (isset($_POST['action']) && $_POST['action'] === 'save_all_effects') {
        foreach ($available_effects as $effect_id => $effect) {
            $enabled = isset($_POST['effect_enabled_' . $effect_id]);
            if ($enabled && !in_array($effect_id, $active_effects)) {
                $active_effects[] = $effect_id;
            } elseif (!$enabled && in_array($effect_id, $active_effects)) {
                $active_effects = array_diff($active_effects, [$effect_id]);
            }

            // Process settings for this effect
            if (isset($effect['controls'])) {
                $settings = [];
                foreach ($effect['controls'] as $control) {
                    $key = $control['key'];
                    $post_key = 'effect_' . $effect_id . '_' . $key;
                    if (isset($_POST[$post_key])) {
                        $value = $_POST[$post_key];
                        switch ($control['type']) {
                            case 'toggle':
                                $settings[$key] = isset($_POST[$post_key]);
                                break;
                            case 'range':
                                $settings[$key] = floatval($value);
                                break;
                            case 'color':
                                $settings[$key] = sanitize_hex_color($value);
                                break;
                            default:
                                $settings[$key] = sanitize_text_field($value);
                        }
                    } else if ($control['type'] === 'toggle') {
                        $settings[$key] = false;
                    }
                }
                if (!empty($settings)) {
                    update_option('sitefx_' . $effect_id . '_settings', $settings);
                }
            }
        }
        update_option('sitefx_active_effects', $active_effects);
        echo '<div class="notice notice-success"><p>All effects updated successfully!</p></div>';
    }

    ?>

    <!-- Background Preview Container -->

    
    <div class="wrap">
        
        <!-- Main Content -->
        <div style="position: relative; z-index: 1; height: 100%;">
        <h1 class="title" style="">SiteFX Effects Manager</h1>
        
        <form method="post">
            <input type="hidden" name="action" value="save_all_effects">
            
            <!-- Top Bar with Effect Icons and Save Button -->
            <div class="sitefx-top-bar">
                <div class="sitefx-effect-icons">
                    <?php 
                        foreach ($available_effects as $effect_id => $effect): 
                            $is_active = in_array($effect_id, $active_effects);
                            $svg_path = plugin_dir_url(__FILE__) . 'effects/' . $effect_id . '/icon.svg';
                    ?>
                        <div class="effect-icon" data-effect-id="<?php echo esc_attr($effect_id); ?>" onclick="showEffectPanel('<?php echo esc_js($effect_id); ?>')" style="opacity: <?php echo $is_active ? '1' : '0.5'; ?>;" title="<?php echo esc_attr($effect['name']); ?>" 
                           onmouseover="this.style.backgroundColor='rgba(255,255,255,0.1)'" 
                           onmouseout="this.style.backgroundColor='transparent'">
                            <span style="display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin-bottom: 2px;">
                                <img src="<?php echo esc_url($svg_path); ?>" alt="<?php echo esc_attr($effect_id); ?> icon" style="width: 100%; height: 100%; display: block; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));">
                            </span>
                            <span style="font-size: clamp(8px, 2vw, 10px); text-transform: uppercase; letter-spacing: 0.5px; text-align: center;"><?php echo esc_html($effect_id); ?></span>
                        </div>
                    <?php endforeach; ?>
                </div>
                
                
                <div class="sitefx-save-button glass-button large">
                    <button type="submit" class="button-primary" onmouseover="" onmouseout="">
                            Save All Changes
                    </button>
                </div>
            </div>
            
            <div class="sitefx-effects-container">
                <?php foreach ($available_effects as $effect_id => $effect): ?>
                    <div id="effect-panel-<?php echo esc_attr($effect_id); ?>" class="sitefx-effect-panel" style="">
                        <div class="effect-panel-inner">
                            <h2 class="title">
                                <span style="">
                                    <?php $svg_path = plugin_dir_url(__FILE__) . 'effects/' . $effect_id . '/icon.svg'; ?>
                                    <img src="<?php echo esc_url($svg_path); ?>" alt="<?php echo esc_attr($effect_id); ?> icon" style="">
                                </span>
                                <?php echo esc_html($effect['name']); ?>
                            </h2>
                            <p class="description" style=""><?php echo esc_html($effect['description']); ?></p>
                            <p class="category" style=""><strong>Category:</strong> <?php echo esc_html($effect['category']); ?> | <strong>Version:</strong> <?php echo esc_html($effect['version']); ?></p>
                            
                            <!-- Toggle Effect -->
                            <div class="toggle_effect">
                                <label class="enable_area">
                                    <input type="checkbox" name="effect_enabled_<?php echo esc_attr($effect_id); ?>" value="1" <?php checked(in_array($effect_id, $active_effects)); ?> style="transform: scale(clamp(1, 2vw, 1.2)); accent-color: #667eea;">
                                    <strong>Enable this effect</strong>
                                </label>
                                
                                <div style="display: flex; gap: 10px; align-items: center;">
                                    <?php if ($effect_id === 'lensflare'): ?>
                                        <button class="trigger-button" type="button" id="trigger-lensflare-btn" onclick="triggerLensflareAnimation()" >
                                            Trigger Flare
                                        </button>
                                    <?php endif; ?>
                                    <div class="reset-button glass-button ">
                                        <button type="button" class="" onclick="resetEffectDefaults('<?php echo esc_js($effect_id); ?>')">
                                            Reset Defaults
                                        </button>
                                    </div>
                                </div>
                            </div>
                            
                            <?php if (isset($effect['controls'])): ?>
                                <!-- Effect Settings -->
                                <div class="sitefx-effect-settings" style="margin-top: 25px;">
                                    <h3>Settings</h3>
                                    <?php 
                                    $current_settings = get_option('sitefx_' . $effect_id . '_settings', []);
                                    foreach ($effect['controls'] as $control): 
                                        // Skip the 'enabled' control since we have the main toggle
                                        if ($control['key'] === 'enabled') continue;
                                        
                                        // Skip individual position controls for lens flare since we group them
                                        if ($effect_id === 'lensflare' && ($control['key'] === 'start_y' || $control['key'] === 'center_y' || $control['key'] === 'end_y')) continue;
                                        
                                        $current_value = isset($current_settings[$control['key']]) ? $current_settings[$control['key']] : $control['default'];
                                        $field_name = 'effect_' . $effect_id . '_' . $control['key'];
                                    ?>
                                        <div class="position-pickers" style="margin: clamp(15px, 4vw, 20px) 0;">
                                            <?php if ($effect_id === 'lensflare' && ($control['key'] === 'start_x' || $control['key'] === 'center_x' || $control['key'] === 'end_x')): ?>
                                                <!-- Special grouped position controls for lens flare -->
                                                <?php if ($control['key'] === 'start_x'): ?>
                                                    <label>
                                                        Start Position
                                                    </label>
                                                    <div class="position-picker" style="">
                                                        <div>
                                                            <input type="text" 
                                                                id="<?php echo esc_attr($field_name); ?>" 
                                                                name="<?php echo esc_attr($field_name); ?>" 
                                                                value="<?php echo esc_attr($current_value); ?>" 
                                                                style="width: 80px;">
                                                        </div>
                                                        <div>
                                                            <input type="text" 
                                                                id="effect_<?php echo esc_attr($effect_id); ?>_start_y" 
                                                                name="effect_<?php echo esc_attr($effect_id); ?>_start_y" 
                                                                value="<?php echo esc_attr(isset($current_settings['start_y']) ? $current_settings['start_y'] : '0%'); ?>" 
                                                                style="width: 80px;">
                                                        </div>
                                                        <button class="green" type="button" 
                                                            onclick="startPositionPicker('start')" 
                                                            style="">
                                                            <span style="">
                                                                <img src="<?php echo esc_url(plugin_dir_url(__FILE__) . 'effects/lensflare/pin.svg'); ?>" alt="Pin" style="">
                                                            </span>
                                                        </button>
                                                    </div>
                                                <?php elseif ($control['key'] === 'center_x'): ?>
                                                    <label>
                                                        Flare Position
                                                    </label>
                                                    <div class="position-picker">
                                                        <div>
                                                            <input type="text" id="<?php echo esc_attr($field_name); ?>"  name="<?php echo esc_attr($field_name); ?>" value="<?php echo esc_attr($current_value); ?>" style="width: 80px;">
                                                        </div>
                                                        <div>
                                                            <input type="text" id="effect_<?php echo esc_attr($effect_id); ?>_center_y" name="effect_<?php echo esc_attr($effect_id); ?>_center_y" value="<?php echo esc_attr(isset($current_settings['center_y']) ? $current_settings['center_y'] : '50%'); ?>" style="width: 80px;">
                                                        </div>
                                                        <button class="yellow" type="button" onclick="startPositionPicker('flare')">
                                                            <span style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;">
                                                                <img src="<?php echo esc_url(plugin_dir_url(__FILE__) . 'effects/lensflare/pin.svg'); ?>" alt="Pin" style="">
                                                            </span>
                                                        </button>
                                                    </div>
                                                <?php elseif ($control['key'] === 'end_x'): ?>
                                                    <label style="">
                                                        End Position
                                                    </label>
                                                    <div class="position-picker">
                                                        <div style="">
                                                            <input type="text" id="<?php echo esc_attr($field_name); ?>" name="<?php echo esc_attr($field_name); ?>" value="<?php echo esc_attr($current_value); ?>" style="width: 80px;">
                                                        </div>
                                                        <div style="">
                                                            <input type="text" id="effect_<?php echo esc_attr($effect_id); ?>_end_y" name="effect_<?php echo esc_attr($effect_id); ?>_end_y" value="<?php echo esc_attr(isset($current_settings['end_y']) ? $current_settings['end_y'] : '100%'); ?>" style="width: 80px;">
                                                        </div>
                                                        <button class="blue" type="button" onclick="startPositionPicker('end')" >
                                                            <span style="">
                                                                <img src="<?php echo esc_url(plugin_dir_url(__FILE__) . 'effects/lensflare/pin.svg'); ?>" alt="Pin" style="">
                                                            </span>
                                                        </button>
                                                    </div>
                                                <?php endif; ?>
                                            <?php else: ?>
                                                <!-- Standard control rendering -->
                                                <label for="<?php echo esc_attr($field_name); ?>">
                                                    <?php echo esc_html($control['label']); ?>
                                                </label>
                                            
                                                <?php switch ($control['type']): case 'toggle': ?>
                                                    <input type="checkbox" id="<?php echo esc_attr($field_name); ?>" name="<?php echo esc_attr($field_name); ?>" value="1" <?php checked($current_value); ?> >
                                                    <?php break; ?>
                                                <?php case 'range': ?>
                                                    <div class="range">
                                                        <input type="range" id="<?php echo esc_attr($field_name); ?>" name="<?php echo esc_attr($field_name); ?>" min="<?php echo esc_attr($control['min']); ?>" max="<?php echo esc_attr($control['max']); ?>" step="<?php echo esc_attr(isset($control['step']) ? $control['step'] : 1); ?>" value="<?php echo esc_attr($current_value); ?>" >
                                                        <span id="<?php echo esc_attr($field_name); ?>_value"><?php echo esc_html($current_value); ?></span>
                                                    </div>
                                                    <?php break; ?>
                                                    
                                                <?php case 'color': ?>
                                                    <input type="color" id="<?php echo esc_attr($field_name); ?>" name="<?php echo esc_attr($field_name); ?>" value="<?php echo esc_attr($current_value); ?>">
                                                    <?php break; ?>
                                                    
                                                <?php case 'select': ?>
                                                    <select id="<?php echo esc_attr($field_name); ?>"  name="<?php echo esc_attr($field_name); ?>">
                                                        <?php foreach ($control['options'] as $option): ?>
                                                            <option value="<?php echo esc_attr($option); ?>" <?php selected($current_value, $option); ?> > <?php echo esc_html(ucwords(str_replace('-', ' ', $option))); ?></option>
                                                        <?php endforeach; ?>
                                                    </select>
                                                    <?php break; ?>
                                                    
                                                <?php default: ?>
                                                    <input type="text" 
                                                        id="<?php echo esc_attr($field_name); ?>" 
                                                        name="<?php echo esc_attr($field_name); ?>" 
                                                        value="<?php echo esc_attr($current_value); ?>" 
                                                        style="width: 100%;">
                                                <?php endswitch; ?>
                                            <?php endif; ?>
                                        </div>
                                    <?php endforeach; ?>
                                </div>
                            <?php endif; ?>
                            
                            <!-- Bottom spacing for comfortable scrolling -->
                            <div style="height: clamp(30px, 6vw, 50px);"></div>
                        </div>
                    </div>
                <?php endforeach; ?>
                
                <!-- Default message when no effect is selected -->
                <div id="no-effect-selected">
                    <span>
                        <img src="<?php echo esc_url(plugin_dir_url(__FILE__) . 'effects/lensflare/icon.svg'); ?>" alt="lensflare icon" style="">
                    </span>
                    <p>Click an effect icon above to configure its settings</p>
                </div>
                
            </div>
        </form>
        </div> <!-- Close main content div -->
    </div>
    
    <script>


    // Make plugin URL available globally for effect scripts
    window.sitefx_plugin_url = '<?php echo plugin_dir_url(__FILE__); ?>';
    // Show effect panel function
    function showEffectPanel(effectId) {
        // Hide all panels
        document.querySelectorAll('.sitefx-effect-panel').forEach(function(panel) {
            panel.style.display = 'none';
        });
        
        // Hide the default message
        document.getElementById('no-effect-selected').style.display = 'none';
        
        // Show the selected panel
        document.getElementById('effect-panel-' + effectId).style.display = 'block';
        
        // Update icon states (add active styling)
        document.querySelectorAll('.effect-icon').forEach(function(icon) {
            icon.style.backgroundColor = 'transparent';
            icon.style.transform = 'scale(1)';
        });
        
        // Highlight the active icon
        event.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
        event.currentTarget.style.transform = 'scale(1.1)';
        
        // Effects are already loaded automatically, no need to load on click
    }
    
    // Function to load effect preview in background
    function loadEffectPreview(effectId) {
        // Remove only the specific effect being loaded (for re-loading)
    
        const existingEffect = document.getElementById('sitefx_' + effectId);
        if (existingEffect) {
            existingEffect.remove();
        }
        // Remove any existing stylesheets for this specific effect
        const existingStyles = document.querySelectorAll('link[href*="effects/' + effectId + '/style.css"]');
        existingStyles.forEach(el => el.remove());
        // Check if script is already loaded to prevent duplicates
        if (window['sitefx_' + effectId + '_loaded']) {
            return;
        }
        // Create default settings for the effect BEFORE loading script
        createDefaultSettings(effectId);
        // Override page check functions to always return true for admin preview
        window['sitefx_' + effectId + '_check_pages'] = function() {
            return true;
        };
        
        // Wait a brief moment for settings to be ready, then load CSS and script
        setTimeout(function() {
            // Load CSS file first
            const cssLink = document.createElement('link');
            cssLink.rel = 'stylesheet';
            cssLink.href = '<?php echo plugin_dir_url(__FILE__); ?>effects/' + effectId + '/style.css';
            document.head.appendChild(cssLink);
            // Helper to load scripts in order
            function loadScriptOnce(src, id, callback) {
                if (document.getElementById(id)) {
                    callback();
                    return;
                }
                const s = document.createElement('script');
                s.src = src;
                s.id = id;
                s.onload = callback;
                document.head.appendChild(s);
            }
            // Load Three.js and its addons before effect script
            loadScriptOnce('<?php echo plugin_dir_url(__FILE__); ?>js/utilities.js', 'sitefx-utilities', function() {
                loadScriptOnce('<?php echo plugin_dir_url(__FILE__); ?>js/lib/three_old/three.special.min.js', 'sitefx-threejs', function() {
                    loadScriptOnce('<?php echo plugin_dir_url(__FILE__); ?>js/lib/three_old/addons/GeometryUtils.min.js', 'sitefx-geometryutils', function() {
                        loadScriptOnce('<?php echo plugin_dir_url(__FILE__); ?>js/lib/three_old/addons/OrbitControls.min.js', 'sitefx-orbigcontrols', function() {
                            loadScriptOnce('<?php echo plugin_dir_url(__FILE__); ?>js/lib/three_old/addons/OBJLoaderFaces.min.js', 'sitefx-objloaderfaces', function() {
                                // Now load the effect script as before
                                const script = document.createElement('script');
                                script.src = '<?php echo plugin_dir_url(__FILE__); ?>effects/' + effectId + '/script.js';
                                script.onload = function() {
                                    // Mark this effect as loaded

                                    createDefaultSettings(effectId);
                                   
                                    window['sitefx_' + effectId + '_loaded'] = true;
                                    // Dynamically load effect-specific preview JS if it exists
                                    var effectPreviewScript = document.createElement('script');
                                    effectPreviewScript.src = '<?php echo plugin_dir_url(__FILE__); ?>effects/' + effectId + '/preview.js';
                                    effectPreviewScript.onload = function() {
                                        if (typeof window['sitefx_' + effectId + '_preview'] === 'function') {
                                            window['sitefx_' + effectId + '_preview']();
                                        }
                                    };
                                    effectPreviewScript.onerror = function() {};
                                    document.head.appendChild(effectPreviewScript);
                                };
                                script.onerror = function() {};
                                document.head.appendChild(script);
                            });
                        });
                    });
                });
            });
        }, 100); // Close the setTimeout
    }
    
    // Function to create default settings for effects
    function createDefaultSettings(effectId) {
        // Create the global settings object synchronously first
        const settingsVarName = 'sitefx_' + effectId + '_opts';
        
        // Read current form values for this effect
        const currentSettings = {};
        const formInputs = document.querySelectorAll(`[id^="effect_${effectId}_"]`);
        
        formInputs.forEach(input => {
            const settingKey = input.id.replace(`effect_${effectId}_`, '');
            let value = input.value;
            
            // Convert values based on input type
            if (input.type === 'checkbox') {
                value = input.checked;
            } else if (input.type === 'range') {
                value = parseInt(value);
            }
            
            // Set both the raw key and the prefixed key that effects expect
            currentSettings[settingKey] = value;
            currentSettings[effectId + '_' + settingKey] = value;
        });
        
        // Immediate fallback settings to prevent undefined errors
        const immediateSettings = Object.assign({
            enabled: true,
            opacity: 50,
            pages: '*',
            // Add effect-specific page settings that the scripts expect
            [effectId + '_pages']: '*'
        }, currentSettings);
        
        window[settingsVarName] = immediateSettings;
        window.sitefx_options = window.sitefx_options || {};
        window.sitefx_options[effectId] = window[settingsVarName];
        window.sitefx_options_data = window.sitefx_options_data || {};
        window.sitefx_options_data[effectId] = window[settingsVarName];
        
        // Add wildcard classes to body to ensure page checks pass
        document.body.classList.add('*');
        document.body.classList.add('home');
        
        // Then load the full config asynchronously and merge with form values
        fetch('<?php echo plugin_dir_url(__FILE__); ?>effects/' + effectId + '/config.json')
            .then(response => response.json())
            .then(config => {
                // Start with config defaults, then override with current form values
                const fullSettings = Object.assign({}, config.settings || {}, currentSettings);
                
                // Ensure page settings exist
                if (!fullSettings.pages) fullSettings.pages = '*';
                if (!fullSettings[effectId + '_pages']) fullSettings[effectId + '_pages'] = '*';
                
                // Update the global settings object
                window[settingsVarName] = fullSettings;
                window.sitefx_options = window.sitefx_options || {};
                window.sitefx_options[effectId] = window[settingsVarName];
                window.sitefx_options_data = window.sitefx_options_data || {};
                window.sitefx_options_data[effectId] = window[settingsVarName];

                // Trigger options update if the effect has an options function
                if (typeof window['sitefx_' + effectId + '_options'] === 'function') {
                    setTimeout(() => {
                        window['sitefx_' + effectId + '_options']();
                    }, 100);
                }
            })
            .catch(error => {
                console.warn('Could not load config for', effectId, ', keeping form-based settings');
            });
    }
    
    // Update range value displays and progress fill
    document.querySelectorAll('input[type="range"]').forEach(function(range) {
        const valueSpan = document.getElementById(range.id + '_value');
        
        // Function to update progress fill
        function updateProgress() {
            const value = (range.value - range.min) / (range.max - range.min) * 100;
            range.style.background = `linear-gradient(90deg, #ff9a56 0%, #ffad56 ${value}%, rgba(255, 255, 255, 0.2) ${value}%)`;
            if (valueSpan) {
                valueSpan.textContent = range.value;
            }
        }
        
        // Initialize progress
        updateProgress();
        
        // Update on input
        range.addEventListener('input', updateProgress);
        
        // Add real-time effect updating for range inputs
        if (range.id.startsWith('effect_')) {
            range.addEventListener('input', function() {
                const parts = this.id.split('_');
                if (parts.length >= 3) {
                    const effectId = parts[1];
                    const settingKey = parts.slice(2).join('_');
                    // Convert range values to numbers
                    const value = parseInt(this.value);
                    updateEffectSettings(effectId, settingKey, value);
                }
            });
        }
    });
    
    // Add real-time updating for select, text, color, and checkbox inputs
    document.querySelectorAll('select, input[type="text"], input[type="color"], input[type="checkbox"]').forEach(function(input) {
        if (input.id && input.id.startsWith('effect_')) {
            input.addEventListener('change', function() {
                const parts = this.id.split('_');
                if (parts.length >= 3) {
                    const effectId = parts[1];
                    const settingKey = parts.slice(2).join('_');
                    
                    // For checkboxes, use checked property instead of value
                    const inputValue = (this.type === 'checkbox') ? (this.checked ? 1 : 0) : this.value;
                    
                    updateEffectSettings(effectId, settingKey, inputValue);
                }
            });
            
            // For text inputs, also listen to 'input' event for real-time updates
            if (input.type === 'text') {
            }
            // Listen to 'input' event for range sliders for instant updates
            if (input.type === 'range') {
                input.addEventListener('input', function() {
                    const parts = this.id.split('_');
                    if (parts.length >= 3) {
                        const effectId = parts[1];
                        const settingKey = parts.slice(2).join('_');
                        updateEffectSettings(effectId, settingKey, this.value);
                    }
                });
            }
        }
    });
    
    // Function to unload an effect
    function unloadEffect(effectId) {
        
        // Remove effect element
        const effectElement = document.getElementById('sitefx_' + effectId);
        if (effectElement) {
            effectElement.remove();
        }
        
        // Clear any intervals/timers for this effect
        if (window['sitefx_' + effectId + '_intv_func']) {
            clearInterval(window['sitefx_' + effectId + '_intv_func']);
        }
        
        // Remove effect stylesheets
        const effectStyles = document.querySelectorAll('link[href*="effects/' + effectId + '/style.css"]');
        effectStyles.forEach(el => {
            el.remove();
        });

        if (window.sitefx_listeners) {
            window.sitefx_listeners
                .filter(listener => listener.effect_id === effectId)
                .forEach(listener => {
                    listener.target.removeEventListener(listener.event, listener.handler);
                });
            // Optionally, remove them from the array:
            window.sitefx_listeners = window.sitefx_listeners.filter(listener => listener.effect_id !== effectId);
        }

        if( window['sitefx_' + effectId]){
            let unload = window['sitefx_' + effectId].unload;
            if(unload && typeof unload === 'function'){
                unload();
            };
        }

        // Mark as unloaded
        window['sitefx_' + effectId + '_loaded'] = false;
        
        // Clean up effect-specific variables
    }
    
    // Function to update effect settings in real-time
    function updateEffectSettings(effectId, settingKey, settingValue) {
        const settingsVarName = 'sitefx_' + effectId + '_opts';
        
        // Update the global settings object
        if (window[settingsVarName]) {
            // Convert value to proper type
            let processedValue = settingValue;
            if (settingKey === 'opacity' || settingKey.includes('opacity')) {
                processedValue = parseInt(settingValue);
            }
            
            // Update both the raw key and the prefixed key that effects expect
            window[settingsVarName][settingKey] = processedValue;
            window[settingsVarName][effectId + '_' + settingKey] = processedValue;
            
            console.log('Updated', effectId, 'setting:', settingKey, '=', processedValue, 'type:', typeof processedValue);
            // console.log('Also set prefixed key:', effectId + '_' + settingKey, '=', processedValue);
            // console.log('Full settings object now:', window[settingsVarName]);
            
        }
    }

    // Listen for main toggle changes
    document.querySelectorAll('input[type="checkbox"]').forEach(function(checkbox) {
        // Check if this is a main effect enable toggle
        if (checkbox.name && checkbox.name.startsWith('effect_enabled_')) {
            const effectId = checkbox.name.replace('effect_enabled_', '');
            
            checkbox.addEventListener('change', function() {
                // Find the icon for this effect in the top bar
                var icon = document.querySelector('.effect-icon[data-effect-id="' + effectId + '"]');
                if (this.checked) {
                    console.log('Effect enabled:', effectId);
                    if (icon) icon.style.opacity = '1';
                    loadEffectPreview(effectId);
                    // Update enabled key in settings object
                    const settingsVarName = 'sitefx_' + effectId + '_opts';
                    if (window[settingsVarName]) {
                        window[settingsVarName]['enabled'] = true;
                        window[settingsVarName][effectId + '_enabled'] = true;
                        if (typeof window['sitefx_' + effectId + '_options'] === 'function') {
                            window['sitefx_' + effectId + '_options']();
                        }
                    }
                } else {
                    console.log('Effect disabled:', effectId);
                    if (icon) icon.style.opacity = '0.5';
                    unloadEffect(effectId);
                    // Update enabled key in settings object
                    const settingsVarName = 'sitefx_' + effectId + '_opts';
                    if (window[settingsVarName]) {
                        window[settingsVarName]['enabled'] = false;
                        window[settingsVarName][effectId + '_enabled'] = false;
                        if (typeof window['sitefx_' + effectId + '_options'] === 'function') {
                            window['sitefx_' + effectId + '_options']();
                        }
                    }
                }
            });
        }
    });
    
    // Load all enabled effects when page loads
    function loadAllEnabledEffects() {
        // console.log('Checking for enabled effects...');
        const enabledEffects = [];
        
        // Check which effects are currently enabled by looking at main toggle states
        <?php foreach ($available_effects as $effect_id => $effect_config): ?>
            const toggle_<?php echo $effect_id; ?> = document.querySelector('input[name="effect_enabled_<?php echo $effect_id; ?>"]');
            // console.log('Checking <?php echo $effect_id; ?>:', toggle_<?php echo $effect_id; ?>, toggle_<?php echo $effect_id; ?> ? toggle_<?php echo $effect_id; ?>.checked : 'element not found');
            if (toggle_<?php echo $effect_id; ?> && toggle_<?php echo $effect_id; ?>.checked) {
                enabledEffects.push('<?php echo $effect_id; ?>');
            }
        <?php endforeach; ?>
        
         console.log('Loading enabled effects:', enabledEffects);
        
        // Load each enabled effect
        enabledEffects.forEach(function(effectId, index) {
            // Stagger the loading slightly to prevent conflicts
            setTimeout(function() {
                console.log('Auto-loading effect:', effectId);
                loadEffectPreview(effectId);
            }, index * 200);
        });
    }
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadAllEnabledEffects);
    } else {
        loadAllEnabledEffects();
    }
    
    // Position Picker for Lens Flare
    let pickingMode = null;
    let originalCursor = null;
    
    function startPositionPicker(mode) {
        pickingMode = mode;
        originalCursor = document.body.style.cursor;
        document.body.style.cursor = 'crosshair';
        
        // Create overlay with instruction
        const overlay = document.createElement('div');
        overlay.id = 'position-picker-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            z-index: 999999;
            background: rgba(0,0,0,0.1);
            cursor: crosshair;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        overlay.innerHTML = `
            <div style="
                background: rgba(0,0,0,0.9);
                color: white;
                padding: 20px;
                border-radius: 10px;
                text-align: center;
                font-family: Arial, sans-serif;
                max-width: 300px;
                pointer-events: none;
            ">
                <h3 style="margin: 0;">
                    <img src="<?php echo esc_url(plugin_dir_url(__FILE__) . 'icons/pin.svg'); ?>" alt="Position Pin" style="display: block; width: 1.2em; height: 1.2em; vertical-align: middle; margin: auto;">
                    Position Picker
                </h3>
                <p style="margin: 0 0 10px 0;">Click anywhere to set the <strong>start</strong> position</p>
                <p style="margin: 0; font-size: 12px; opacity: 0.8;">Press ESC to cancel</p>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // Add click handler
        overlay.addEventListener('click', handlePositionClick);
        
        // Add escape handler
        document.addEventListener('keydown', handleEscapeKey);
    }
    
    function handlePositionClick(e) {
        if (!pickingMode) return;
        
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        
        const xPercent = Math.round((e.clientX / windowWidth) * 100 * 100) / 100;
        const yPercent = Math.round((e.clientY / windowHeight) * 100 * 100) / 100;
        
        // Update the form inputs based on the picking mode
        if (pickingMode === 'start') {
            const xInput = document.getElementById('effect_lensflare_start_x');
            const yInput = document.getElementById('effect_lensflare_start_y');
            if (xInput) xInput.value = xPercent + '%';
            if (yInput) yInput.value = yPercent + '%';
            // console.log('Start position set to:', xPercent + '%', yPercent + '%');
            
            // Update the live preview
            updateEffectSettings('lensflare', 'start_x', xPercent + '%');
            updateEffectSettings('lensflare', 'start_y', yPercent + '%');
        } else if (pickingMode === 'flare') {
            const xInput = document.getElementById('effect_lensflare_center_x');
            const yInput = document.getElementById('effect_lensflare_center_y');
            if (xInput) xInput.value = xPercent + '%';
            if (yInput) yInput.value = yPercent + '%';
            // console.log('Flare position set to:', xPercent + '%', yPercent + '%');
            
            // Update the live preview
            updateEffectSettings('lensflare', 'center_x', xPercent + '%');
            updateEffectSettings('lensflare', 'center_y', yPercent + '%');
        } else if (pickingMode === 'end') {
            const xInput = document.getElementById('effect_lensflare_end_x');
            const yInput = document.getElementById('effect_lensflare_end_y');
            if (xInput) xInput.value = xPercent + '%';
            if (yInput) yInput.value = yPercent + '%';
            // console.log('End position set to:', xPercent + '%', yPercent + '%');
            
            // Update the live preview
            updateEffectSettings('lensflare', 'end_x', xPercent + '%');
            updateEffectSettings('lensflare', 'end_y', yPercent + '%');
        }
        
        stopPositionPicker();
    }
    
    function handleEscapeKey(e) {
        if (e.key === 'Escape' && pickingMode) {
            stopPositionPicker();
        }
    }
    
    function stopPositionPicker() {
        pickingMode = null;
        document.body.style.cursor = originalCursor || '';
        
        const overlay = document.getElementById('position-picker-overlay');
        if (overlay) {
            overlay.remove();
        }
        
        document.removeEventListener('keydown', handleEscapeKey);
    }
    
    // Lens Flare Trigger Function
    function triggerLensflareAnimation() {
        try {
            if (window.triggerLensflare) {
                window.triggerLensflare();
            }
        } catch (error) {
            console.error('Error triggering lens flare:', error);
        }
    }
    
    // Reset Effect Defaults Function
    function resetEffectDefaults(effectId) {
        // Fetch the config file for this effect
        fetch('<?php echo plugin_dir_url(__FILE__); ?>effects/' + effectId + '/config.json')
            .then(response => response.json())
            .then(config => {
                if (config && config.controls) {
                    // Reset each control to its default value
                    config.controls.forEach(control => {
                        const fieldName = 'effect_' + effectId + '_' + control.key;
                        const input = document.getElementById(fieldName);
                        
                        if (input) {
                            switch (control.type) {
                                case 'toggle':
                                    input.checked = control.default;
                                    // Trigger change event for real-time updates
                                    input.dispatchEvent(new Event('change'));
                                    break;
                                case 'range':
                                    input.value = control.default;
                                    // Update the value display
                                    const valueSpan = document.getElementById(fieldName + '_value');
                                    if (valueSpan) {
                                        valueSpan.textContent = control.default;
                                    }
                                    // Update progress fill
                                    const value = (control.default - control.min) / (control.max - control.min) * 100;
                                    input.style.background = `linear-gradient(90deg, #ff9a56 0%, #ffad56 ${value}%, rgba(255, 255, 255, 0.2) ${value}%)`;
                                    // Trigger input event for real-time updates
                                    input.dispatchEvent(new Event('input'));
                                    break;
                                case 'color':
                                case 'text':
                                case 'select':
                                default:
                                    input.value = control.default;
                                    // Trigger change event for real-time updates
                                    input.dispatchEvent(new Event('change'));
                                    break;
                            }
                            
                            console.log('Reset', effectId, control.key, 'to default:', control.default);
                        }
                        
                        // Handle special lensflare Y position fields
                        if (effectId === 'lensflare') {
                            if (control.key === 'start_x') {
                                const yInput = document.getElementById('effect_lensflare_start_y');
                                if (yInput) {
                                    const startYDefault = config.controls.find(c => c.key === 'start_y')?.default || '0%';
                                    yInput.value = startYDefault;
                                    yInput.dispatchEvent(new Event('change'));
                                }
                            } else if (control.key === 'center_x') {
                                const yInput = document.getElementById('effect_lensflare_center_y');
                                if (yInput) {
                                    const centerYDefault = config.controls.find(c => c.key === 'center_y')?.default || '50%';
                                    yInput.value = centerYDefault;
                                    yInput.dispatchEvent(new Event('change'));
                                }
                            } else if (control.key === 'end_x') {
                                const yInput = document.getElementById('effect_lensflare_end_y');
                                if (yInput) {
                                    const endYDefault = config.controls.find(c => c.key === 'end_y')?.default || '100%';
                                    yInput.value = endYDefault;
                                    yInput.dispatchEvent(new Event('change'));
                                }
                            }
                        }
                    });
                    
                    console.log('Reset all settings for', effectId, 'to defaults');
                }
            })
            .catch(error => {
                console.error('Could not load config for', effectId, ':', error);
            });
    }
    </script>
    
    <?php

  
    
}

function sitefx_enqueue_admin_dependencies($hook) {
    if ($hook !== 'settings_page_sitefx-effects') {
        return;
    }
    $plugin_url = plugin_dir_url(__FILE__);
    wp_enqueue_script('sitefx-admin-script', $plugin_url . 'js/admin.js');
    wp_enqueue_style('sitefx-admin-style', $plugin_url . 'css/admin.css');
    wp_enqueue_style('sitefx-admin-style', $plugin_url . 'css/sitefx.css');

    wp_enqueue_script('gl-lib', $plugin_url . 'js/lib/three_old/three.special.min.js', array('jquery'), null, true);
    wp_enqueue_script('gl-geometryutils-script', $plugin_url . 'js/lib/three_old/addons/GeometryUtils.min.js', array('gl-lib'), null, true);
    wp_enqueue_script('gl-objloaderfaces-script', $plugin_url . 'js/lib/three_old/addons/OBJLoaderFaces.min.js', array('gl-lib'), null, true);
    wp_enqueue_script('gl-orbitcontrols', $plugin_url . 'js/lib/three_old/addons/OrbitControls.min.js', array('gl-lib'), null, true);
    // wp_enqueue_script('html-canvas', $plugin_url . 'js/lib/html2canvas.min.js', null, true);
    wp_enqueue_script('sitefx-utilities', $plugin_url . 'js/utilities.js', [], null, true);
}
add_action('admin_enqueue_scripts', 'sitefx_enqueue_admin_dependencies');

