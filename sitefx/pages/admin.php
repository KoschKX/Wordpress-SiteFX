<?php
	global $sitefx_effect_manager;


	// Handle modular effects form submission
	if (isset($_POST['sitefx_effects_action'])) {
		if ($_POST['sitefx_effects_action'] === 'update_effects') {
			// Update active effects
			$selected_effects = isset($_POST['active_effects']) ? $_POST['active_effects'] : [];
			update_option('sitefx_active_effects', $selected_effects);
			
			// Update individual effect settings
			$available_effects = $sitefx_effect_manager->get_available_effects();
			foreach ($available_effects as $effect_id => $effect) {
				if (isset($effect['controls'])) {
					$settings = [];
					foreach ($effect['controls'] as $control) {
						$key = $effect_id . '_' . $control['key'];
						if (isset($_POST[$key])) {
							$value = $_POST[$key];
							
							switch ($control['type']) {
								case 'toggle':
									$settings[$control['key']] = isset($_POST[$key]);
									break;
								case 'range':
									$settings[$control['key']] = floatval($value);
									break;
								case 'color':
									$settings[$control['key']] = sanitize_hex_color($value);
									break;
								default:
									$settings[$control['key']] = sanitize_text_field($value);
							}
						} else if ($control['type'] === 'toggle') {
							$settings[$control['key']] = false;
						}
					}
					$sitefx_effect_manager->update_effect_settings($effect_id, $settings);
				}
			}
			
			echo '<div class="notice notice-success"><p>Effects settings updated!</p></div>';
		}
	}
?>

<div class="wrap sitefx">
   <h1><?php esc_html_e( 'Site FX', 'sitefx' ); ?></h1>
   <div id="content_wrap">
	   <div id="main">
		   <div id="controls">

				<!-- Modular Effects Section -->
				<section id="modular_effects">
					<h1 class="title">Effects</h1>
					<form method="post" action="">
						<input type="hidden" name="sitefx_effects_action" value="update_effects" />
						
						<?php
						$available_effects = $sitefx_effect_manager->get_available_effects();
						$active_effects = get_option('sitefx_active_effects', []);
						
						foreach ($available_effects as $effect_id => $effect) {
							$is_active = in_array($effect_id, $active_effects);
							   echo '<div class="effect-group">';
							   echo '<h3 class="effect-title">' . esc_html($effect['name']) . '</h3>';
							   echo '<p class="effect-desc">' . esc_html($effect['description']) . '</p>';
							
							// Enable/Disable checkbox
							echo '<div class="control">';
							echo '<label><input type="checkbox" name="active_effects[]" value="' . esc_attr($effect_id) . '"' . ($is_active ? ' checked' : '') . '> Enable this effect</label>';
							echo '</div>';
							
							// Effect-specific controls
							if (isset($effect['controls']) && is_array($effect['controls'])) {
								$effect_settings = $sitefx_effect_manager->get_effect_settings($effect_id);
								
								foreach ($effect['controls'] as $control) {
									$control_key = $effect_id . '_' . $control['key'];
									$control_value = isset($effect_settings[$control['key']]) ? $effect_settings[$control['key']] : $control['default'];
									
									   echo '<div class="control">';
									echo '<label for="' . esc_attr($control_key) . '">' . esc_html($control['label']) . ': </label>';
									
									switch ($control['type']) {
										case 'toggle':
											echo '<input type="checkbox" id="' . esc_attr($control_key) . '" name="' . esc_attr($control_key) . '" value="1"' . ($control_value ? ' checked' : '') . ' />';
											break;
										case 'range':
											echo '<input type="range" id="' . esc_attr($control_key) . '" name="' . esc_attr($control_key) . '" value="' . esc_attr($control_value) . '" min="' . esc_attr($control['min']) . '" max="' . esc_attr($control['max']) . '" step="' . esc_attr($control['step']) . '" oninput="document.getElementById(\'' . esc_attr($control_key) . '_val\').innerText = this.value;" />';
											echo '<span id="' . esc_attr($control_key) . '_val" class="range_value">' . esc_html($control_value) . '</span>';
											break;
										case 'color':
											echo '<input type="color" id="' . esc_attr($control_key) . '" name="' . esc_attr($control_key) . '" value="' . esc_attr($control_value) . '" />';
											break;
										case 'text':
											echo '<input type="text" id="' . esc_attr($control_key) . '" name="' . esc_attr($control_key) . '" value="' . esc_attr($control_value) . '" />';
											break;
										case 'select':
											echo '<select id="' . esc_attr($control_key) . '" name="' . esc_attr($control_key) . '">';
											foreach ($control['options'] as $option) {
												$selected = ($control_value === $option) ? ' selected' : '';
												echo '<option value="' . esc_attr($option) . '"' . $selected . '>' . esc_html($option) . '</option>';
											}
											echo '</select>';
											break;
									}
									echo '</div>';
								}
							}
							
							// Add trigger button for lensflare effect
							if ($effect_id === 'lensflare' && $is_active) {
								   echo '<div class="control lensflare-trigger">';
								echo '<button type="button" id="trigger-lensflare" class="button button-secondary" onclick="triggerLensflareFromAdmin()">🌟 Trigger Lens Flare Animation</button>';
								echo '<span id="lensflare-status" style="margin-left: 10px; font-style: italic; color: #666;"></span>';
								echo '</div>';
							}
							
							echo '</div>';
						}
						?>
						
						   <div class="control full center submit-row">
							<input type="submit" value="Save Effects Settings" class="button button-primary" />
						</div>
					</form>
				</section>
				
				   <br/>
				   <div class="clear"></div>
				   <div class="spacer"></div>
			</div>
			   <div id="loader"></div>
			<div id="kosch_message"></div>
		</div>
	</div>
</div>

<script type="text/javascript">
function triggerLensflareFromAdmin() {
	var button = document.getElementById('trigger-lensflare');
	var status = document.getElementById('lensflare-status');
	
	if (!button || !status) return;
	
	// Disable button and show status
	button.disabled = true;
	button.textContent = '🌟 Triggering...';
	status.textContent = 'Opening preview window...';
	
	// Open a new window/tab to trigger the effect
	var previewWindow = window.open('<?php echo home_url(); ?>', 'lensflare_preview', 'width=800,height=600');
	
	if (previewWindow) {
		// Wait for the window to load, then try to trigger the effect
		setTimeout(function() {
			try {
				if (previewWindow.triggerLensflare) {
					var result = previewWindow.triggerLensflare();
					if (result) {
						status.textContent = 'Animation triggered! Check the preview window.';
						status.style.color = '#0073aa';
					} else {
						status.textContent = 'Effect not ready. Make sure it\'s enabled and loaded.';
						status.style.color = '#d63638';
					}
				} else {
					status.textContent = 'Effect function not found. Make sure it\'s enabled.';
					status.style.color = '#d63638';
				}
			} catch (e) {
				status.textContent = 'Cross-origin access blocked. Check preview window manually.';
				status.style.color = '#dba617';
			}
			
			// Re-enable button
			button.disabled = false;
			button.textContent = '🌟 Trigger Lens Flare Animation';
			
			// Clear status after 5 seconds
			setTimeout(function() {
				status.textContent = '';
			}, 5000);
		}, 2000);
	} else {
		status.textContent = 'Could not open preview window. Check popup blocker.';
		status.style.color = '#d63638';
		button.disabled = false;
		button.textContent = '🌟 Trigger Lens Flare Animation';
	}
}
</script>
