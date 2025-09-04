var sitefx_leaves = (() => {

    const target = '.wp-site-blocks';
    let container;
    let listeners = [];

    // Cache DOM queries
    const docElem = document.documentElement;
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
    // Dynamic leaf count based on device performance and screen size
    let COUNT = 60;

    function getDynamicLeafCount() {
        const base = 40;
        const area = winW * winH;
        let perf = 1;
        if (navigator.hardwareConcurrency) {
            perf = Math.min(navigator.hardwareConcurrency / 4, 2);
        }
        // Lower count for small screens, higher for large screens and more cores
        let count = Math.floor(base + area / 35000 * perf);
        return Math.max(40, Math.min(count, 80));
    }
    let SIZE_SMALL = 6;
    let SIZE_LARGE = 18;
    let GRAVITY = 1.5;
    /**
     * Three.js scene objects
     */
    let scene, camera, renderer, leafTexture, leaves = [];
    // Cache window dimensions
    let winW = window.innerWidth;
    let winH = window.innerHeight;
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
        // Cache window dimensions for wind calculations
        winW = window.innerWidth;
        winH = window.innerHeight;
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
            wind.vortexCenter.x = rand(-winW / 2, winW / 2);
            wind.vortexCenter.y = rand(-winH / 2, winH / 2);
            wind.vortexCenter.z = rand(-400, 400);
            wind.vortexZDirection = Math.random() > 0.5 ? -1 : 1;
            let groupSize = Math.floor(leaves.length * rand(0.3, 0.6));
            wind.vortexGroup = [];
            // Use Fisher-Yates shuffle for performance
            let indices = Array.from({
                length: leaves.length
            }, (_, i) => i);
            for (let i = leaves.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            for (let i = 0; i < groupSize; i++) wind.vortexGroup.push(leaves[indices[i]]);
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

        container = document.querySelector('#sitefx_leaves .sitefx_container');

        renderer = new THREE.WebGLRenderer({
          antialias: window.devicePixelRatio <= 1,
          powerPreference: "high-performance",
          stencil: false,
          depth: false,
          alpha: true
        });
        renderer.setPixelRatio(1); // Force 1x pixel ratio for performance
        renderer.setSize(winW, winH);
        renderer.domElement.id = 'sitefx_leaves_canvas';
        container.appendChild(renderer.domElement);
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(70, winW / winH, 1, bounds);
        camera.position.z = bounds * 0.5;
        const textureLoader = new THREE.TextureLoader();
        const leafImgUrl = (window.sitefx_plugin_url ? window.sitefx_plugin_url : '') + '/effects/leaves/assets/leaf.png';
        leafTexture = textureLoader.load(leafImgUrl, () => {
            createLeaves();
            animation();
        });

        site_fx_listener('leaves',window ,'beforeunload', () => {
          if (renderer && renderer.domElement) {
              renderer.domElement.style.visibility = 'hidden';
          }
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
            this.length = this.size * rand(0.75, 1.25);
            this.width = this.size * rand(0.55, 1.15);
            this.curvature = rand(0.6, 1.4);
            this.mass = rand(0.65, 1.6);
            this.drag = rand(0.82, 0.995) * 2; // wider drag range
            this.airResistance = rand(0.96, 0.998);
            this.tumblePhase = rand(0, Math.PI * 2);
            this.tumbleSpeed = rand(0.008, 0.022) * (SIZE_LARGE / this.size) * rand(0.7, 1.3);
            this.geometry = new THREE.PlaneGeometry(this.length, this.width, leafSegments, leafSegments);
            // Pick a random color from the three options
            const colorChoices = [sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC];
            const colorIdx = Math.floor(Math.random() * colorChoices.length);
            this.material = new THREE.ShaderMaterial({
                uniforms: {
                    tMap: {
                        value: leafTexture
                    },
                    uColor: {
                        value: new THREE.Color(colorChoices[colorIdx])
                    },
                    uBend: {
                        value: 0.0
                    }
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
                        pos.z += bend * sin(x * 3.1415 + y * 2.0) * 2.0 * y;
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
                        gl_FragColor.rgb = mix(color, vec3(0.85,0.9,0.8), fog * 0.2);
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
            // --- Interpolation states ---
            this.prevState = {
                position: this.position.clone(),
                rotation: 0,
                flipAngle: 0,
                opacity: 1,
                bendAmount: 0
            };
            this.currState = {
                position: this.position.clone(),
                rotation: 0,
                flipAngle: 0,
                opacity: 1,
                bendAmount: 0
            };
            this.reset(true);
            scene.add(this.mesh);
        }
        /**
         * Resets leaf position, velocity, and appearance
         * @param {boolean} isInitial - If true, called from constructor
         */
        reset(isInitial = false) {
            this.mass = rand(0.6, 1.7);
            this.curvature = rand(0.6, 1.5);
            // --- BATCHED GEOMETRY RECREATION ---
            // Only recreate geometry every N resets to avoid CPU spikes
            const BATCH_SIZE = 8; // Only recreate geometry for 1 out of every 8 resets
            if (!Leaf._resetCounter) Leaf._resetCounter = 0;
            Leaf._resetCounter++;
            let newLength = this.size * rand(0.7, 1.3);
            let newWidth = this.size * rand(0.5, 1.2);
            let geometryChanged = (this.length !== newLength) || (this.width !== newWidth);
            this.length = newLength;
            this.width = newWidth;
            if (geometryChanged && (Leaf._resetCounter % BATCH_SIZE === 0)) {
                this.mesh.geometry.dispose();
                this.mesh.geometry = new THREE.PlaneGeometry(this.length, this.width, leafSegments, leafSegments);
            }
            this.drag = rand(0.85, 0.99);
            this.airResistance = rand(0.97, 0.995);
            this.tumblePhase = rand(0, Math.PI * 2);
            // Increase tumbleSpeed for more visible rotation
            this.tumbleSpeed = rand(0.01, 0.03) * (SIZE_LARGE / this.size);
            if (geometryChanged) {
                this.mesh.geometry.dispose();
                this.mesh.geometry = new THREE.PlaneGeometry(this.length, this.width, leafSegments, leafSegments);
            }
            // Pick a new random color on reset
            const colorChoices = [sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC];
            const colorIdx = Math.floor(Math.random() * colorChoices.length);
            if (this.mesh.material && this.mesh.material.uniforms && this.mesh.material.uniforms.uColor) {
                this.mesh.material.uniforms.uColor.value = new THREE.Color(colorChoices[colorIdx]);
            }
            // Improved: Randomize Y spawn over a much wider range for initial spawn
            // Some leaves start above, some inside, some just below the visible area

            let ySpawn
            if (isInitial) {
                ySpawn = rand(-winH / 2 + bounds * 0.5, winH / 2 + bounds * 2);
            } else {
                ySpawn = rand(winH / 2 + bounds, winH / 2 + bounds * 2);
            }

            this.position.set(
                rand(-winW / 2, winW / 2), ySpawn, rand(-(bounds * 0.5), (bounds * 0.5))
            );
            // Initial velocity: downward Y, some random X/Z drift
            this.velocity.set(
                rand(-0.5, 0.5) * this.drag * rand(0.85, 1.15),
                -Math.abs(GRAVITY * this.mass * rand(0.7, 1.2) * rand(0.85, 1.15)),
                rand(-0.5, 0.5) * this.drag * rand(0.85, 1.15)
            );
            // Set a random respawn delay for next time
            if (typeof this.spawned === 'undefined') {
                // First creation: stagger spawn
                this.respawnDelay = Math.floor(rand(10, 120));
                this.spawned = false;
                this.mesh.visible = false;
            } else {
                this.respawnDelay = Math.floor(rand(10, 120));
                this.spawned = true;
                this.mesh.visible = true;
            }
            this.acceleration.set(0, 0, 0);
            this.rotation = rand(0, 2 * Math.PI);
            this.flipAngle = rand(0, 2 * Math.PI);
            this.bendAmount = 0;
            this.inertia = 0.7 + (this.length * this.width) / (this.mass * 20.0);
            // Increase angularVelocity for more visible rotation
            this.angularVelocity.set(
                rand(-0.05, 0.05),
                rand(-0.05, 0.05),
                rand(-0.05, 0.05)
            );
            this.angularAcceleration.set(0, 0, 0);
            // Interpolation states
            this.prevState.position.copy(this.position);
            this.currState.position.copy(this.position);
            this.prevState.rotation = this.rotation;
            this.currState.rotation = this.rotation;
            this.prevState.flipAngle = this.flipAngle;
            this.currState.flipAngle = this.flipAngle;
            this.prevState.opacity = 1;
            this.currState.opacity = 1;
            this.prevState.bendAmount = 0;
            this.currState.bendAmount = 0;
        }
        storePrevState() {
            this.prevState.position.copy(this.currState.position);
            this.prevState.rotation = this.currState.rotation;
            this.prevState.flipAngle = this.currState.flipAngle;
            this.prevState.opacity = this.currState.opacity;
            this.prevState.bendAmount = this.currState.bendAmount;
        }
        physicsUpdate(timeScale) {
            // Animate bend based on wind, flutter, and tumbling
            if (!Leaf._frameTime) Leaf._frameTime = performance.now();
            let frameTime = Leaf._frameTime;
            // More varied bending and tumbling
            let bendBase = Math.sin(this.tumblePhase + this.rotation * rand(0.65, 0.85)) * rand(0.16, 0.22);
            let windBend = Math.sin(wind.azimuth + wind.elevation + frameTime * 0.001 + this.tumblePhase * rand(0.7, 1.3)) * wind.intensity * rand(0.11, 0.15);
            let flutterBend = Math.sin(frameTime * rand(0.0017, 0.0023) + this.tumblePhase * rand(0.9, 1.1)) * rand(0.07, 0.09);
            this.bendAmount = bendBase + windBend + flutterBend;
            if (this.material && this.material.uniforms && this.material.uniforms.uBend) {
                this.material.uniforms.uBend.value = this.bendAmount;
            }
            let topLimit = winH / 2 + 300;
            if (this.position.y > topLimit) {
                this.velocity.y -= rand(0.45, 0.65) * timeScale;
                this.position.y = topLimit;
            }
            this.rotation += this.tumbleSpeed * timeScale * rand(0.95, 1.05);
            this.flipAngle += this.tumbleSpeed * timeScale * rand(0.95, 1.05);
            // --- Reuse vectors ---
            let windVec = this._windVec || (this._windVec = new THREE.Vector3());
            windVec.set(
                Math.cos(wind.azimuth + this.tumblePhase * rand(0.1, 0.3)) * Math.cos(wind.elevation) * (wind.intensity * rand(0.95, 1.05)),
                Math.sin(wind.azimuth + this.tumblePhase * rand(0.1, 0.3)) * Math.cos(wind.elevation) * (wind.intensity * rand(0.95, 1.05)),
                Math.sin(wind.elevation) * (wind.intensity * rand(0.95, 1.05))
            );
            let gravityVec = this._gravityVec || (this._gravityVec = new THREE.Vector3());
            gravityVec.set(0, -GRAVITY * this.mass * timeScale * rand(0.95, 1.08), 0);
            let vortexVec = this._vortexVec || (this._vortexVec = new THREE.Vector3());
            vortexVec.set(0, 0, 0);
            if (wind.vortexActive) {
                let dx = this.position.x - wind.vortexCenter.x;
                let dy = this.position.y - wind.vortexCenter.y;
                let dz = this.position.z - wind.vortexCenter.z;
                let dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                if (dist < wind.vortexRadius) {
                    let swirl = wind.vortexStrength * (1 - dist / wind.vortexRadius) * rand(0.95, 1.15);
                    vortexVec.x = -dy * swirl * 0.0025 * rand(0.7, 1.3) * timeScale;
                    vortexVec.y = dx * swirl * 0.0025 * rand(0.7, 1.3) * timeScale;
                    vortexVec.z = wind.vortexZDirection * swirl * 0.0012 * rand(0.7, 1.3) * timeScale;
                }
            }
            let turbulenceVec = this._turbulenceVec || (this._turbulenceVec = new THREE.Vector3());
            turbulenceVec.set(
                rand(-0.32, 0.32) * timeScale,
                rand(-0.18, 0.18) * timeScale,
                rand(-0.15, 0.15) * timeScale
            );
            let dragMag = this.velocity.lengthSq() * this.drag * rand(0.0006, 0.0008) * timeScale;
            let dragForce = this._dragForce || (this._dragForce = new THREE.Vector3());
            dragForce.copy(this.velocity).multiplyScalar(-dragMag);
            let liftDir = this._liftDir || (this._liftDir = new THREE.Vector3());
            liftDir.set(-this.velocity.y, this.velocity.x, 0).normalize();
            let liftMag = Math.abs(Math.sin(this.tumblePhase + frameTime * this.tumbleSpeed * 0.001)) * rand(0.035, 0.045) * this.mass * rand(0.7, 1.3) * timeScale;
            let liftForce = this._liftForce || (this._liftForce = new THREE.Vector3());
            liftForce.copy(liftDir).multiplyScalar(liftMag);
            if (Math.random() < 0.004 * timeScale) {
                this.velocity.multiplyScalar(rand(0.68, 0.97));
            }
            if (Math.random() < 0.003 * timeScale) {
                this.velocity.y += rand(0.7, 1.7) * timeScale;
            }
            this.acceleration.copy(windVec).add(gravityVec).add(vortexVec).add(turbulenceVec).add(dragForce).add(liftForce);
            this.velocity.add(this.acceleration);
            if (this.velocity.y < -8.5 * timeScale) this.velocity.y = -8.5 * timeScale;
            this.position.add(this.velocity);
            let margin = 100;
            if (!this.spawned) {
                if (this.respawnDelay > 0) {
                    this.respawnDelay--;
                    return;
                } else {
                    this.spawned = true;
                    this.mesh.visible = true;
                    return;
                }
            }
            if (
                this.position.x < -winW / 2 - margin ||
                this.position.x > winW / 2 + margin ||
                this.position.y < -winH / 2 - margin ||
                this.position.y > winH / 2 + margin ||
                this.position.z < -(bounds * 0.5) ||
                this.position.z > (bounds * 0.5)
            ) {
                if (this.respawnDelay > 0) {
                    this.respawnDelay--;
                } else {
                    this.reset();
                }
            }
            let tumble = this._tumble || (this._tumble = new THREE.Vector3());
            tumble.set(
                Math.sin(this.tumblePhase + frameTime * this.tumbleSpeed * 0.001) * rand(0.028, 0.035) * timeScale,
                Math.cos(this.tumblePhase + frameTime * this.tumbleSpeed * 0.001) * rand(0.028, 0.035) * timeScale,
                rand(-0.018, 0.018) * timeScale
            );
            this.angularAcceleration.copy(tumble).add(this.angularVelocity.clone().multiplyScalar(-0.027 * timeScale));
            this.angularVelocity.add(this.angularAcceleration);
            // Store current state for interpolation
            this.currState.position.copy(this.position);
            this.currState.rotation = this.rotation;
            this.currState.flipAngle = this.flipAngle;
            // Opacity based on flip and distance to boundary
            let flipScale = Math.abs(Math.sin(this.flipAngle));
            if (flipScale < 0.22) flipScale = 0.22;
            let targetOpacity = 0.28 + 0.72 * flipScale;
            let dx = Math.max(0, Math.abs(this.position.x) - (window.innerWidth / 2));
            let dy = Math.max(0, Math.abs(this.position.y) - (window.innerHeight / 2));
            let dz = Math.max(0, Math.abs(this.position.z));
            let maxDist = bounds;
            let distFrac = Math.max(dx, dy, dz) / maxDist;
            if (distFrac > 0) {
                targetOpacity *= Math.max(0, 1 - distFrac);
            }
            this.currState.opacity = this.mesh.material.opacity !== undefined ? this.mesh.material.opacity + (targetOpacity - this.mesh.material.opacity) * 0.18 : targetOpacity;
            this.currState.bendAmount = this.bendAmount;
        }
        interpolate(alpha) {
            // Interpolate position, rotation, flipAngle, opacity, bendAmount
            this.mesh.position.lerpVectors(this.prevState.position, this.currState.position, alpha);
            let rot = this.prevState.rotation + (this.currState.rotation - this.prevState.rotation) * alpha;
            let flip = this.prevState.flipAngle + (this.currState.flipAngle - this.prevState.flipAngle) * alpha;
            let bend = this.prevState.bendAmount + (this.currState.bendAmount - this.prevState.bendAmount) * alpha;
            let opacity = this.prevState.opacity + (this.currState.opacity - this.prevState.opacity) * alpha;
            // Smooth rotation transitions
            this.smoothRotZ = this.smoothRotZ !== undefined ? this.smoothRotZ + (rot - this.smoothRotZ) * 0.18 : rot;
            this.smoothRotX = this.smoothRotX !== undefined ? this.smoothRotX + (Math.sin(this.tumblePhase + rot * 0.7) * 0.7 * this.inertia - this.smoothRotX) * 0.18 : Math.sin(this.tumblePhase + rot * 0.7) * 0.7 * this.inertia;
            this.smoothRotY = this.smoothRotY !== undefined ? this.smoothRotY + (Math.cos(this.tumblePhase + rot * 0.7) * 0.7 * this.inertia - this.smoothRotY) * 0.18 : Math.cos(this.tumblePhase + rot * 0.7) * 0.7 * this.inertia;
            this.mesh.rotation.z = this.smoothRotZ;
            this.mesh.rotation.x = this.smoothRotX;
            this.mesh.rotation.y = this.smoothRotY;
            this.mesh.material.opacity = opacity;
            if (this.material && this.material.uniforms && this.material.uniforms.uBend) {
                this.material.uniforms.uBend.value = bend;
            }
        }
    }

    /**
     * Creates all leaf objects for the scene
     */
    function createLeaves() {
        leaves.forEach(leaf => scene.remove(leaf.mesh));
        leaves = [];
        // Only use dynamic count if not set by config
        if (typeof sitefx_options['leaves'] === 'object' && sitefx_options['leaves']['count'] !== undefined) {
            COUNT = parseInt(sitefx_options['leaves']['count']);
        } else {
            COUNT = getDynamicLeafCount();
        }
        for (let i = 0; i < COUNT; i++) leaves.push(new Leaf());
    }

    // --- Fixed timestep physics loop and interpolated render loop ---
    let lastPhysicsTime = performance.now();
    let accumulator = 0;
    let PHYSICS_HZ = 60;
    let PHYSICS_DT = 1000 / PHYSICS_HZ;
    let physicsTimeScale = 1;
    let skipNextFrame = false;

    function setPhysicsFramerate(fps) {
        PHYSICS_HZ = Math.max(1, Math.floor(fps));
        PHYSICS_DT = 1000 / PHYSICS_HZ;
        physicsTimeScale = 60 / PHYSICS_HZ; // scale so 60Hz is baseline
    }

    // Advanced batching: process leaves in batches for physics updates
    function physicsStep() {
        updateWind();
        // Batching is not needed for this scale, revert to simple loop for stability
        for (let i = 0; i < leaves.length; i++) {
            leaves[i].physicsUpdate(physicsTimeScale);
        }
    }

    // Advanced batching: process leaves in batches for rendering
    function renderStep(alpha) {
        // Only update mesh transforms and uniforms, no geometry/material changes
        for (let i = 0; i < leaves.length; i++) {
            leaves[i].interpolate(alpha);
        }
        renderer.render(scene, camera);
        // Clear cached frame time for next frame
        Leaf._frameTime = undefined;
    }

    // --- Performance-optimized animation loop ---
    function animation() {
        if (!checkEnabled('leaves')) return;

        if (needsRefresh || leaves.length !== COUNT) {
            leaves.forEach(leaf => scene.remove(leaf.mesh));
            leaves = [];
            createLeaves();
            needsRefresh = false;
        }

        let now = performance.now();
        let delta = now - lastPhysicsTime;
        lastPhysicsTime = now;

        // Ignore large delta after resume or resize
        if (skipNextFrame || delta > 1000) {
            accumulator = 0;
            skipNextFrame = false;
            renderStep(0);
            requestAnimationFrame(animation);
            return;
        }
        accumulator += delta;

        // Only run one physics step per frame (unless catching up after a pause)
        if (accumulator >= PHYSICS_DT) {
            physicsStep();
            for (let i = 0; i < leaves.length; i++) {
                leaves[i].storePrevState();
            }
            accumulator -= PHYSICS_DT;
            // If still behind, drop excess accumulator to avoid long frames
            if (accumulator > PHYSICS_DT * 2) accumulator = 0;
        }

        // Interpolation alpha for smooth rendering
        let alpha = accumulator / PHYSICS_DT;
        renderStep(alpha);
        requestAnimationFrame(animation);
    }

    /**
     * Handles window resize events for responsive rendering
     */
    function resetLeafStates() {
        accumulator = 0;
        lastPhysicsTime = performance.now();
        skipNextFrame = true;
        for (let i = 0; i < leaves.length; i++) {
            leaves[i].prevState.position.copy(leaves[i].position);
            leaves[i].currState.position.copy(leaves[i].position);
            leaves[i].prevState.rotation = leaves[i].rotation;
            leaves[i].currState.rotation = leaves[i].rotation;
            leaves[i].prevState.flipAngle = leaves[i].flipAngle;
            leaves[i].currState.flipAngle = leaves[i].flipAngle;
            leaves[i].prevState.opacity = leaves[i].mesh.material.opacity;
            leaves[i].currState.opacity = leaves[i].mesh.material.opacity;
            leaves[i].prevState.bendAmount = leaves[i].bendAmount;
            leaves[i].currState.bendAmount = leaves[i].bendAmount;
        }
        physicsStep();
        for (let i = 0; i < leaves.length; i++) {
            leaves[i].storePrevState();
        }
        renderStep(0);
    }

    site_fx_listener('leaves',window,'resize', () => {
        fitCanvas('leaves', renderer, camera, function(){
            resetLeafStates();
            console.log('leaves resized');
        });
        
    });
    /*
    site_fx_listener('leaves',document,'visibilitychange', () => {
        if (document.visibilityState === 'visible') { resetLeafStates(); }
    });
    */

    /**
     * Applies configuration options from global settings
     */
    function applyOptions() {
        let options=sitefx_options['leaves'] || {};
        enabled = options['enabled'];

        if (typeof options !== 'object') return;

        let opacity = parseFloat(options['leaves_opacity']) * 0.01;
        let blendmode = options['fleaves_blendmode'];
        if (blendmode && blendmode.indexOf(':')) {
            blendmode = blendmode.split(':')[0];
        }
        /* SAFARI FIX */
        if (blendmode == 'soft-light' && jQuery('body').attr('data-browser') == 'safari') {
            blendmode = 'lighten';
            opacity = Math.min(opacity * 0.1, 1);
        }
        docElem.style.setProperty('--leaves_opacity', opacity);
        docElem.style.setProperty('--leaves_blendmode', blendmode);

        let sizeChanged = false;
        if (options['count'] !== undefined) COUNT = parseInt(options['count']);
        if (options['size_small'] !== undefined && SIZE_SMALL !== parseInt(options['size_small'])) {
            SIZE_SMALL = parseInt(options['size_small']);
            sizeChanged = true;
        }
        if (options['size_large'] !== undefined && SIZE_LARGE !== parseInt(options['size_large'])) {
            SIZE_LARGE = parseInt(options['size_large']);
            sizeChanged = true;
        }

        if (options['leaf_colora'] !== undefined) sitefx_leaves_colorA = options['leaf_colora'];
        if (options['leaf_colorb'] !== undefined) sitefx_leaves_colorB = options['leaf_colorb'];
        if (options['leaf_colorc'] !== undefined) sitefx_leaves_colorC = options['leaf_colorc'];

        LEAF_COLORS = [sitefx_leaves_colorA, sitefx_leaves_colorB, sitefx_leaves_colorC];

        if (options['wind_intensity'] !== undefined) wind.intensity = parseInt(options['wind_intensity']) * 0.01;
        if (options['turbulence'] !== undefined) wind.turbulence = parseInt(options['turbulence']) * 0.01;
        if (options['gust_intensity'] !== undefined) wind.gustIntensity = parseInt(options['gust_intensity']) * 0.05;
        if (options['gust_frequency'] !== undefined) wind.gustFrequency = parseInt(options['gust_frequency']) * 0.001;
        if (options['gust_duration'] !== undefined) wind.gustDuration = parseInt(options['gust_duration']) * 1.0;

        sitefx_apply_standard_options('leaves');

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
    };

    /**
     * Initializes effect on document ready
     */
    function sitefx_leaves_create() {
        if (jQuery('#sitefx_leaves').length) {
            return;
        }
        jQuery('body').append('<div id="sitefx_leaves"></div>');
        jQuery('#sitefx_leaves').append('<div class="sitefx_container"></div>');

        applyOptions();
        init();
    }

    jQuery(document).ready(function() {
        sitefx_leaves_create();
    });

    unload = function() {
      
    }
    return { unload: unload };
    
})();

