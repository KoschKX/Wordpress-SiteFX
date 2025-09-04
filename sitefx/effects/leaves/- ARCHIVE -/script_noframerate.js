var sitefx_leaves = (() => {

    let target = '.wp-site-blocks';
    let container;
    let enabled = true;
    let targetFPS = 60;
    let frameDuration = 1000 / targetFPS;
    
    /**
     * Leaf color options (set by config)
     * @type {string}
     */
    let sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC;

    /**
     * Number of segments for leaf geometry (higher = smoother bending)
     * @type {number}
     */
    let leafSegments = 5;
    /**
     * Boundary for leaf reset and camera far plane
     * @type {number}
     */
    let bounds = 1000;
    
    // --- Config ---
    /**
     * Leaf effect configuration
     */
    let COUNT = 60;
    let SIZE_SMALL = 6;
    let SIZE_LARGE = 18;
    let GRAVITY = 2;
    /**
     * Three.js scene objects
     */
    let scene, camera, renderer, leafTexture, leaves = [];
    /**
     * Flag to refresh leaves
     * @type {boolean}
     */
    let needsRefresh = false;
    /**
     * Wind simulation parameters
     * @type {object}
     */
    let wind = {
        azimuth: Math.random() * 2 * Math.PI,
        elevation: (Math.random() - 0.5) * Math.PI / 8,
        intensity: 0.45,
        turbulence: 0.09,
        directionOsc: Math.random() * 100,
        gustActive: false,
        gustTimer: 0,
        gustDuration: 140,
        gustIntensity: 1.7,
        gustFrequency: 0.006,
        gustCooldown: 0,
        gustAzimuth: 0,
        gustElevation: 0,
        gustCenter: {
            x: 0,
            y: 0,
            z: 0
        },
        gustStrength: 7,
        gustRadius: 320,
        gustZDirection: -1,
        vortexActive: false,
        vortexTimer: 0,
        vortexDuration: 200,
        vortexCenter: {
            x: 0,
            y: 0,
            z: 0
        },
        vortexStrength: 16,
        vortexRadius: 370,
        vortexZDirection: -1,
        vortexGroup: [],
        vortexGroupParams: {
            swirlAngleBase: 0,
            swirlStrength: 0
        }
    };

    /**
     * Returns a random float between a and b
     * @param {number} a
     * @param {number} b
     * @returns {number}
     */
    const rand = (a, b) => a + Math.random() * (b - a);

    /**
     * Updates wind, gust, and vortex parameters for realism
     */
    function updateWind() {
        // Smoother gust/vortex transitions, less abrupt randomness
        if (wind.gustCooldown > 0) wind.gustCooldown--;
        if (!wind.gustActive && wind.gustCooldown === 0) {
            let freq = wind.gustFrequency * rand(0.7, 2.0);
            if (Math.random() < freq) {
                wind.gustActive = true;
                wind.gustTimer = wind.gustDuration;
                wind.gustAzimuth = wind.azimuth + rand(-Math.PI / 10, Math.PI / 10);
                wind.gustElevation = wind.elevation + rand(-Math.PI / 20, Math.PI / 20);
                wind.gustZDirection = Math.random() > 0.6 ? -1 : 1;
                wind.gustCooldown = Math.floor(rand(60, 200));
            }
        }
        if (wind.gustActive) {
            wind.gustTimer--;
            let fade = Math.sin(Math.PI * (1 - wind.gustTimer / wind.gustDuration));
            wind.azimuth = wind.azimuth * (1 - fade) + wind.gustAzimuth * fade;
            wind.elevation = wind.elevation * (1 - fade) + wind.gustElevation * fade;
            wind.intensity = wind.intensity * (1 - fade) + wind.gustIntensity * fade;
            if (wind.gustTimer <= 0) wind.gustActive = false;
        }
        if (!wind.vortexActive && Math.random() < 0.008) {
            wind.vortexActive = true;
            wind.vortexTimer = wind.vortexDuration + rand(60, 160);
            wind.vortexFadeOut = 60 + rand(30, 80); // fade out period
            wind.vortexCenter.x = rand(-window.innerWidth / 2, window.innerWidth / 2);
            wind.vortexCenter.y = rand(-window.innerHeight / 2, window.innerHeight / 2);
            wind.vortexCenter.z = rand(-400, 400);
            wind.vortexZDirection = Math.random() > 0.5 ? -1 : 1;
            let groupSize = Math.floor(leaves.length * rand(0.3, 0.6));
            wind.vortexGroup = [];
            let shuffled = leaves.slice().sort(() => Math.random() - 0.5);
            for (let i = 0; i < groupSize; i++) wind.vortexGroup.push(shuffled[i]);
            wind.vortexGroupParams.swirlAngleBase = rand(0, Math.PI * 2);
            wind.vortexGroupParams.swirlStrength = rand(1.3, 2.5);
        }
        if (wind.vortexActive) {
            wind.vortexTimer--;
            if (wind.vortexTimer <= wind.vortexFadeOut && wind.vortexTimer > 0) {
                // fade out vortex strength
                wind.vortexGroupParams.swirlStrength *= 0.97;
            }
            if (wind.vortexTimer <= 0) {
                wind.vortexActive = false;
            }
        }
        wind.directionOsc += 0.011 + Math.random() * (wind.turbulence + 0.03);
        wind.azimuth += Math.sin(wind.directionOsc) * 0.03 + rand(-1, 1) * (wind.turbulence + 0.03) * 0.02;
        wind.elevation += Math.cos(wind.directionOsc * 0.7) * 0.011 + rand(-1, 1) * (wind.turbulence + 0.03) * 0.011;
        wind.azimuth = (wind.azimuth + 2 * Math.PI) % (2 * Math.PI);
        wind.elevation = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, wind.elevation));
    }

    /**
     * Initializes Three.js scene, camera, renderer, and loads leaf texture
     */
    function init() {

        const main = document.querySelector(target);
            container = document.querySelector('#sitefx_leaves .sitefx_container');

        const oldCanvas = document.getElementById('sitefx_leaves_canvas');
        if (oldCanvas) oldCanvas.remove();
        renderer = new THREE.WebGLRenderer({
            alpha: true
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.domElement.id = 'sitefx_leaves_canvas';
        renderer.domElement.style.position = 'fixed';
        renderer.domElement.style.top = '0';
        renderer.domElement.style.left = '0';
        renderer.domElement.style.pointerEvents = 'none';
        renderer.domElement.style.zIndex = '10';
        container.appendChild(renderer.domElement);
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 1, bounds);
        camera.position.z = bounds * 0.5;
        const textureLoader = new THREE.TextureLoader();
        const leafImgUrl = (window.sitefx_plugin_url ? window.sitefx_plugin_url : '') + '/img/leaf.png';
        leafTexture = textureLoader.load(leafImgUrl, () => {
            createLeaves();
            animate();
        });
    }

    /**
     * Represents a single animated leaf with physics and bending
     */
    class Leaf {
    /**
     * Creates a new leaf mesh and initializes properties
     */
    constructor() {
            this.size = rand(SIZE_SMALL, SIZE_LARGE);
            this.length = this.size * rand(0.8, 1.2);
            this.width = this.size * rand(0.6, 1.1);
            this.curvature = rand(0.7, 1.3);
            this.mass = rand(0.7, 1.5);
            this.drag = rand(0.85, 0.99);
            this.airResistance = rand(0.97, 0.995);
            this.tumblePhase = rand(0, Math.PI * 2);
            this.tumbleSpeed = rand(0.004, 0.012) * (SIZE_LARGE / this.size);
            this.geometry = new THREE.PlaneGeometry(this.length, this.width, leafSegments, leafSegments);
            // Pick a random color from the three options
            const colorChoices = [sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC];
            const colorIdx = Math.floor(Math.random() * colorChoices.length);
            this.material = new THREE.ShaderMaterial({
                uniforms: {
                    tMap: { value: leafTexture },
                    uColor: { value: new THREE.Color(colorChoices[colorIdx]) },
                    uBend: { value: 0.0 }
                },
                vertexShader: `
                    uniform float uBend;
                    varying vec2 vUv;
                    varying vec4 vMVPos;
                    void main() {
                        vUv = uv;
                        vec3 pos = position;
                        // Bend leaf along X axis (length)
                        float bend = uBend;
                        float x = (vUv.x - 0.5);
                        float y = (vUv.y - 0.5);
                        float curve = bend * x * x;
                        pos.z += curve * 12.0; // scale for visible bend
                        // Add some width ripple for realism
                        pos.z += bend * sin(x * 3.1415) * 2.0 * y;
                        vMVPos = modelViewMatrix * vec4(pos, 1.0);
                        gl_Position = projectionMatrix * vMVPos;
                    }
                `,
                fragmentShader: `
                    precision highp float;
                    uniform sampler2D tMap;
                    uniform vec3 uColor;
                    varying vec2 vUv;
                    varying vec4 vMVPos;
                    void main() {
                        float alpha = texture2D(tMap, vUv).g;
                        vec3 color = uColor;
                        float dist = length(vMVPos);
                        float fog = smoothstep(5.0, 10.0, dist);
                        gl_FragColor.rgb = color;
                        gl_FragColor.a = 1.0;
                        if (alpha < 0.01) discard;
                    }
                `,
                transparent: true,
                side: THREE.DoubleSide
            });
            this.position = new THREE.Vector3();
            this.velocity = new THREE.Vector3();
            this.acceleration = new THREE.Vector3();
            this.angularVelocity = new THREE.Vector3();
            this.angularAcceleration = new THREE.Vector3();
            this.mesh = new THREE.Mesh(this.geometry, this.material);
            this.reset(true);
            scene.add(this.mesh);
            this.prevFlipAngle = this.flipAngle || 0;
        }
    /**
     * Resets leaf position, velocity, and appearance
     * @param {boolean} isInitial - If true, called from constructor
     */
    reset(isInitial) {
            this.mass = rand(0.6, 1.7);
            this.curvature = rand(0.6, 1.5);
            this.length = this.size * rand(0.7, 1.3);
            this.width = this.size * rand(0.5, 1.2);
            this.inertia = 0.7 + (this.length * this.width) / (this.mass * 20.0);
            this.drag = rand(0.85, 0.99);
            this.airResistance = rand(0.97, 0.995);
            this.tumblePhase = rand(0, Math.PI * 2);
            // Increase tumbleSpeed for more visible rotation
            this.tumbleSpeed = rand(0.01, 0.03) * (SIZE_LARGE / this.size);
            this.mesh.geometry.dispose();
            this.mesh.geometry = new THREE.PlaneGeometry(this.length, this.width, leafSegments, leafSegments);
            // Pick a new random color on reset
            const colorChoices = [sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC];
            const colorIdx = Math.floor(Math.random() * colorChoices.length);
            if (this.mesh.material && this.mesh.material.uniforms && this.mesh.material.uniforms.uColor) {
                this.mesh.material.uniforms.uColor.value = new THREE.Color(colorChoices[colorIdx]);
            }
            // Always respawn at the top of the screen
            // Spawn leaves at random vertical positions near the top
            this.position.set(
                rand(-window.innerWidth / 2, window.innerWidth / 2),
                rand(window.innerHeight / 2, window.innerHeight / 2 + (bounds * 0.5)) + rand(0, bounds) * Math.random(), // staggered vertical offset
                rand(-(bounds * 0.5), (bounds * 0.5))
            );
            // Initial velocity: downward Y, some random X/Z drift
            this.velocity.set(
                rand(-0.5, 0.5) * this.drag * rand(0.85, 1.15),
                -Math.abs(GRAVITY * this.mass * rand(0.7, 1.2) * rand(0.85, 1.15)),
                rand(-0.5, 0.5) * this.drag * rand(0.85, 1.15)
            );
            this.acceleration.set(0, 0, 0);
            this.rotation = rand(0, 2 * Math.PI);
            this.flipAngle = rand(0, 2 * Math.PI);
            this.bendAmount = 0;
            this.prevFlipAngle = this.flipAngle || 0;
            this.inertia = 0.7 + (this.length * this.width) / (this.mass * 20.0);
            // Increase angularVelocity for more visible rotation
            this.angularVelocity.set(
                rand(-0.05, 0.05),
                rand(-0.05, 0.05),
                rand(-0.05, 0.05)
            );
            this.angularAcceleration.set(0, 0, 0);
        }
    /**
     * Updates leaf physics, position, rotation, bending, and opacity
     */
    update() {

            // Animate bend based on wind, flutter, and tumbling
            let bendBase = Math.sin(this.tumblePhase + this.rotation * 0.7) * 0.18;
            let windBend = Math.sin(wind.azimuth + wind.elevation + Date.now() * 0.001) * wind.intensity * 0.12;
            let flutterBend = Math.sin(Date.now() * 0.002 + this.tumblePhase) * 0.08;
            this.bendAmount = bendBase + windBend + flutterBend;
            if (this.material && this.material.uniforms && this.material.uniforms.uBend) {
                this.material.uniforms.uBend.value = this.bendAmount;
            }
            // --- Realistic leaf physics ---
            // Prevent leaves from escaping above the top
            let topLimit = window.innerHeight / 2 + 300;
            if (this.position.y > topLimit) {
                this.velocity.y -= 0.5;
                this.position.y = topLimit;
            }

            // Tumbling and spinning
            this.rotation += this.tumbleSpeed;
            this.flipAngle += this.tumbleSpeed;

            // Wind vector (with sway)
            let windVec = new THREE.Vector3(
                Math.cos(wind.azimuth) * Math.cos(wind.elevation) * (wind.intensity),
                Math.sin(wind.azimuth) * Math.cos(wind.elevation) * (wind.intensity),
                Math.sin(wind.elevation) * (wind.intensity)
            );

            // Gravity (fall speed)
            let gravityVec = new THREE.Vector3(0, -GRAVITY * this.mass, 0);

            // Vortex
            let vortexVec = new THREE.Vector3(0, 0, 0);
            if (wind.vortexActive) {
                let dx = this.position.x - wind.vortexCenter.x;
                let dy = this.position.y - wind.vortexCenter.y;
                let dz = this.position.z - wind.vortexCenter.z;
                let dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                if (dist < wind.vortexRadius) {
                    let swirl = wind.vortexStrength * (1 - dist / wind.vortexRadius);
                    vortexVec.x = -dy * swirl * 0.002 * rand(0.7, 1.3);
                    vortexVec.y = dx * swirl * 0.002 * rand(0.7, 1.3);
                    vortexVec.z = wind.vortexZDirection * swirl * 0.001 * rand(0.7, 1.3);
                }
            }

            // Turbulence (random flutter)
            let turbulenceVec = new THREE.Vector3(
                rand(-0.25, 0.25),
                rand(-0.15, 0.15),
                rand(-0.12, 0.12)
            );

            // Drag (quadratic, proportional to velocity squared)
            let dragMag = this.velocity.lengthSq() * this.drag * 0.0007;
            let dragForce = this.velocity.clone().multiplyScalar(-dragMag);

            // Lift (perpendicular to velocity, causes flutter)
            let liftDir = new THREE.Vector3(-this.velocity.y, this.velocity.x, 0).normalize();
            let liftMag = Math.abs(Math.sin(this.tumblePhase + Date.now() * this.tumbleSpeed * 0.001)) * 0.04 * this.mass * rand(0.7, 1.3);
            let liftForce = liftDir.multiplyScalar(liftMag);

            // "Stall" effect: leaves sometimes slow down mid-air
            if (Math.random() < 0.003) {
                this.velocity.multiplyScalar(rand(0.7, 0.95));
            }
            // Occasional updrafts
            if (Math.random() < 0.002) {
                this.velocity.y += rand(0.5, 1.5);
            }

            // Sum forces
            this.acceleration.copy(windVec).add(gravityVec).add(vortexVec).add(turbulenceVec).add(dragForce).add(liftForce);
            // Update velocity and position
            this.velocity.add(this.acceleration);
            // Limit terminal velocity (fall speed)
            if (this.velocity.y < -7) this.velocity.y = -7;
            this.position.add(this.velocity);

            // Boundaries and reset
            let margin = 100;
            if (
                this.position.x < -window.innerWidth / 2 - margin ||
                this.position.x > window.innerWidth / 2 + margin ||
                this.position.y < -window.innerHeight / 2 - margin ||
                this.position.y > window.innerHeight / 2 + margin ||
                this.position.z < -(bounds * 0.5) ||
                this.position.z > (bounds * 0.5)
            ) {
                this.reset(false);
            }

            // Tumbling and rotation inertia
            // Tumbling and rotation inertia, with spin burst
            let tumble = new THREE.Vector3(
                Math.sin(this.tumblePhase + Date.now() * this.tumbleSpeed * 0.001) * 0.03,
                Math.cos(this.tumblePhase + Date.now() * this.tumbleSpeed * 0.001) * 0.03,
                rand(-0.015, 0.015)
            );
            this.angularAcceleration.copy(tumble).add(this.angularVelocity.clone().multiplyScalar(-0.025));
            this.angularVelocity.add(this.angularAcceleration);

            // Apply rotation
            this.mesh.position.copy(this.position);
            this.mesh.rotation.x += this.angularVelocity.x;
            this.mesh.rotation.y += this.angularVelocity.y;
            this.mesh.rotation.z += this.angularVelocity.z;

            // Smooth rotation transitions
            this.smoothRotZ = this.smoothRotZ !== undefined ? this.smoothRotZ + (this.rotation - this.smoothRotZ) * 0.18 : this.rotation;
            this.smoothRotX = this.smoothRotX !== undefined ? this.smoothRotX + (Math.sin(this.tumblePhase + this.rotation * 0.7) * 0.7 * this.inertia - this.smoothRotX) * 0.18 : Math.sin(this.tumblePhase + this.rotation * 0.7) * 0.7 * this.inertia;
            this.smoothRotY = this.smoothRotY !== undefined ? this.smoothRotY + (Math.cos(this.tumblePhase + this.rotation * 0.7) * 0.7 * this.inertia - this.smoothRotY) * 0.18 : Math.cos(this.tumblePhase + this.rotation * 0.7) * 0.7 * this.inertia;
            this.mesh.rotation.z = this.smoothRotZ;
            this.mesh.rotation.x = this.smoothRotX;
            this.mesh.rotation.y = this.smoothRotY;

            // Opacity based on flip and distance to boundary
            let flipScale = Math.abs(Math.sin(this.flipAngle));
            if (flipScale < 0.25) flipScale = 0.25;
            let targetOpacity = 0.3 + 0.7 * flipScale;

            // Fade out as leaf approaches boundary
            let dx = Math.max(0, Math.abs(this.position.x) - (window.innerWidth / 2));
            let dy = Math.max(0, Math.abs(this.position.y) - (window.innerHeight / 2));
            let dz = Math.max(0, Math.abs(this.position.z));
            let maxDist = bounds;
            let distFrac = Math.max(dx, dy, dz) / maxDist;
            if (distFrac > 0) {  targetOpacity *= Math.max(0, 1 - distFrac); }
            this.mesh.material.opacity = this.mesh.material.opacity !== undefined ? this.mesh.material.opacity + (targetOpacity - this.mesh.material.opacity) * 0.18 : targetOpacity;
        }
    }

    /**
     * Creates all leaf objects for the scene
     */
    function createLeaves() {
        leaves.forEach(leaf => scene.remove(leaf.mesh));
        leaves = [];
        for (let i = 0; i < COUNT; i++) leaves.push(new Leaf());
    }

    /**
     * Main animation loop: updates wind, leaves, and renders scene
     */
    function animate() {
        applyOptions();
        if(!enabled){return;}

        if (needsRefresh || leaves.length !== COUNT) {
            leaves.forEach(leaf => scene.remove(leaf.mesh));
            leaves = [];
            createLeaves();
            needsRefresh = false;
        }
        updateWind();
        leaves.forEach(leaf => leaf.update());
        renderer.render(scene, camera);
        requestAnimationFrame(animate);
    }

    /**
     * Handles window resize events for responsive rendering
     */
    window.addEventListener('resize', () => {
        if (!renderer || !camera) return;
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    });

    /**
     * Applies configuration options from global settings
     */
    function applyOptions() {
        let opts = window.sitefx_leaves_opts;
        enabled=opts['enabled'];

        if (typeof opts !== 'object') return;

        let opacity=parseFloat(opts['leaves_opacity'])*0.01;
        let blendmode=opts['fleaves_blendmode']; if(blendmode&&blendmode.indexOf(':')){ blendmode=blendmode.split(':')[0];}
        /* SAFARI FIX */
        if(blendmode=='soft-light'&&jQuery('body').attr('data-browser')=='safari'){
            blendmode='lighten'; opacity=Math.min(opacity * 0.1, 1);
        }
        document.documentElement.style.setProperty('--leaves_opacity', opacity);
        document.documentElement.style.setProperty('--leaves_blendmode', blendmode);

        let sizeChanged = false;
        if (opts['count'] !== undefined) COUNT = parseInt(opts['count']);
        if (opts['size_small'] !== undefined && SIZE_SMALL !== parseInt(opts['size_small'])) {
            SIZE_SMALL = parseInt(opts['size_small']);
            sizeChanged = true;
        }
        if (opts['size_large'] !== undefined && SIZE_LARGE !== parseInt(opts['size_large'])) {
            SIZE_LARGE = parseInt(opts['size_large']);
            sizeChanged = true;
        }

        if (opts['leaf_colora'] !== undefined) sitefx_leaves_colorA = opts['leaf_colora'];
        if (opts['leaf_colorb'] !== undefined) sitefx_leaves_colorB = opts['leaf_colorb'];
        if (opts['leaf_colorc'] !== undefined) sitefx_leaves_colorC = opts['leaf_colorc'];

        LEAF_COLORS = [sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC];

        if (opts['wind_intensity'] !== undefined) wind.intensity = parseInt(opts['wind_intensity']) * 0.01;
        if (opts['turbulence'] !== undefined) wind.turbulence = parseInt(opts['turbulence']) * 0.01;
        if (opts['gust_intensity'] !== undefined) wind.gustIntensity = parseInt(opts['gust_intensity']) * 0.05;
        if (opts['gust_frequency'] !== undefined) wind.gustFrequency = parseInt(opts['gust_frequency']) * 0.001;
        if (opts['gust_duration'] !== undefined) wind.gustDuration = parseInt(opts['gust_duration']) * 1.0;

        let maskid=opts['leaves_mask_id'];
        let maskimage; let maskrepeat; let maskposition; let masksize;
        if(maskid){
            let maskobj=jQuery(maskid);
            if(maskobj.length){
            maskimage=maskobj.css('mask-image');
            maskrepeat=maskobj.css('mask-repeat');
            maskposition=maskobj.css('mask-position');
            masksize=maskobj.css('mask-size');
            document.documentElement.style.setProperty('--leaves_maskimage', maskimage);
            document.documentElement.style.setProperty('--leaves_maskrepeat', maskrepeat);
            document.documentElement.style.setProperty('--leaves_maskposition', maskposition);
            document.documentElement.style.setProperty('--leaves_masksize', masksize);
            }
        }


        if (opts['framerate'] !== undefined){
            targetFPS = parseInt(opts['framerate']);
            frameDuration = 1000 / targetFPS;
        }
        let zindex=parseInt(opts['--leaves_zindex']);
        document.documentElement.style.setProperty('--leaves_zindex', zindex);

        if (sizeChanged) needsRefresh = true;
    }

    /**
     * Public API: Refreshes leaf effect with new options
     */
    window.sitefx_leaves_update = function() {
        applyOptions();
        // Remove all old leaves from scene after updating options
        if (leaves && leaves.length) {
            leaves.forEach(leaf => scene.remove(leaf.mesh));
            leaves = [];
        }
        needsRefresh = true;
        if (typeof renderer !== 'undefined' && typeof camera !== 'undefined') {
            renderer.setSize(window.innerWidth, window.innerHeight);
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
        }
    };
    /**
     * Initializes effect on document ready
     */

      function sitefx_leaves_create(){
        if(jQuery('#sitefx_leaves').length){return;}
        jQuery('body').append('<div id="sitefx_leaves"></div>');
        jQuery('#sitefx_leaves').append('<div class="sitefx_container"></div>');

        applyOptions();
        init();
    }
    jQuery(document).ready(function() {
        sitefx_leaves_create();
    });

})();