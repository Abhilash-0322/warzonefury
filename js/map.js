/* ==========================================
   WARZONE FURY - Map / Environment Generator
   Creates a full playable FPS map with buildings,
   cover, terrain and props
   ========================================== */

class GameMap {
    constructor(scene) {
        this.scene = scene;
        this.colliders = [];  // AABB collision boxes
        this.spawnPoints = [];
        this.coverPoints = [];
        this.navPoints = [];   // Navigation points for bots
        this.pickups = [];
        this.buildPieces = []; // Player-built structures
        this.mapSize = 120;
        this.objects = [];
    }

    generate() {
        this._createSkybox();
        this._createGround();
        this._createBuildings();
        this._createCoverObjects();
        this._createProps();
        this._createBoundaryWalls();
        this._createLighting();
        this._generateNavPoints();
        this._generateSpawnPoints();
        this._createPickups();
    }

    _createSkybox() {
        // Gradient sky using a large sphere
        const skyGeo = new THREE.SphereGeometry(500, 32, 32);
        const skyMat = new THREE.ShaderMaterial({
            uniforms: {
                topColor: { value: new THREE.Color(0x0a1628) },
                bottomColor: { value: new THREE.Color(0x1a3050) },
                horizonColor: { value: new THREE.Color(0x2a4060) },
                offset: { value: 20 },
                exponent: { value: 0.4 }
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPos = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPos.xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 bottomColor;
                uniform vec3 horizonColor;
                uniform float offset;
                uniform float exponent;
                varying vec3 vWorldPosition;
                void main() {
                    float h = normalize(vWorldPosition + offset).y;
                    float t = max(pow(max(h, 0.0), exponent), 0.0);
                    vec3 color = mix(horizonColor, topColor, t);
                    if (h < 0.0) color = mix(horizonColor, bottomColor, min(-h * 2.0, 1.0));
                    gl_FragColor = vec4(color, 1.0);
                }
            `,
            side: THREE.BackSide
        });
        const sky = new THREE.Mesh(skyGeo, skyMat);
        this.scene.add(sky);

        // Fog for atmosphere
        this.scene.fog = new THREE.FogExp2(0x1a2a3a, 0.008);
    }

    _createGround() {
        // Main ground
        const groundGeo = new THREE.PlaneGeometry(this.mapSize, this.mapSize, 40, 40);
        
        // Add some terrain variation
        const vertices = groundGeo.attributes.position.array;
        for (let i = 0; i < vertices.length; i += 3) {
            const x = vertices[i];
            const y = vertices[i + 1];
            // Subtle height variation
            vertices[i + 2] = Math.sin(x * 0.05) * Math.cos(y * 0.05) * 0.5;
        }
        groundGeo.computeVertexNormals();

        const groundMat = new THREE.MeshLambertMaterial({
            color: 0x3a4a2a,
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Roads
        this._createRoad(0, 0, this.mapSize, 8, 0);      // Horizontal road
        this._createRoad(0, 0, this.mapSize, 8, Math.PI/2); // Vertical road
        this._createRoad(25, 25, 60, 6, 0);
        this._createRoad(-25, -25, 60, 6, Math.PI/2);
    }

    _createRoad(x, z, length, width, rotation) {
        const roadGeo = new THREE.PlaneGeometry(length, width);
        const roadMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
        const road = new THREE.Mesh(roadGeo, roadMat);
        road.rotation.x = -Math.PI / 2;
        road.rotation.z = rotation;
        road.position.set(x, 0.02, z);
        road.receiveShadow = true;
        this.scene.add(road);

        // Road lines
        const lineGeo = new THREE.PlaneGeometry(length, 0.15);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.rotation.x = -Math.PI / 2;
        line.rotation.z = rotation;
        line.position.set(x, 0.03, z);
        this.scene.add(line);
    }

    _createBuildings() {
        const buildingConfigs = [
            // Large buildings around the map
            { x: -30, z: -30, w: 12, h: 15, d: 12, floors: 3, color: 0x556677 },
            { x: 30, z: -30, w: 10, h: 12, d: 14, floors: 2, color: 0x665544 },
            { x: -30, z: 30, w: 14, h: 10, d: 10, floors: 2, color: 0x554466 },
            { x: 30, z: 30, w: 12, h: 18, d: 12, floors: 4, color: 0x445566 },
            
            // Medium buildings
            { x: -15, z: -15, w: 8, h: 8, d: 8, floors: 2, color: 0x667755 },
            { x: 15, z: -15, w: 8, h: 10, d: 6, floors: 2, color: 0x556655 },
            { x: -15, z: 15, w: 6, h: 8, d: 8, floors: 2, color: 0x665555 },
            { x: 15, z: 15, w: 8, h: 8, d: 8, floors: 2, color: 0x555566 },

            // Small structures
            { x: 0, z: -25, w: 6, h: 6, d: 6, floors: 1, color: 0x777766 },
            { x: -25, z: 0, w: 6, h: 6, d: 6, floors: 1, color: 0x667766 },
            { x: 25, z: 0, w: 5, h: 5, d: 5, floors: 1, color: 0x776666 },
            { x: 0, z: 25, w: 6, h: 7, d: 5, floors: 1, color: 0x666677 },

            // Outer buildings
            { x: -45, z: -10, w: 10, h: 8, d: 8, floors: 2, color: 0x556644 },
            { x: 45, z: 10, w: 8, h: 10, d: 10, floors: 2, color: 0x445566 },
            { x: 10, z: -45, w: 8, h: 6, d: 8, floors: 1, color: 0x665544 },
            { x: -10, z: 45, w: 10, h: 8, d: 6, floors: 2, color: 0x554455 },

            // Center structure (landmark)
            { x: 0, z: 0, w: 8, h: 6, d: 8, floors: 1, color: 0x887766 },
        ];

        buildingConfigs.forEach(cfg => {
            this._createBuilding(cfg);
        });
    }

    _createBuilding(cfg) {
        const { x, z, w, h, d, floors, color } = cfg;

        // Main structure
        const buildGeo = new THREE.BoxGeometry(w, h, d);
        const buildMat = new THREE.MeshLambertMaterial({ color: color });
        const building = new THREE.Mesh(buildGeo, buildMat);
        building.position.set(x, h / 2, z);
        building.castShadow = true;
        building.receiveShadow = true;
        this.scene.add(building);
        this.objects.push(building);

        // Add collider
        this.colliders.push({
            minX: x - w/2, maxX: x + w/2,
            minY: 0, maxY: h,
            minZ: z - d/2, maxZ: z + d/2,
            type: 'building'
        });

        // Windows
        const windowMat = new THREE.MeshBasicMaterial({ color: 0x88aacc });
        const windowDarkMat = new THREE.MeshBasicMaterial({ color: 0x223344 });
        
        for (let floor = 0; floor < floors; floor++) {
            const floorY = 2 + floor * (h / floors);
            
            // Front and back windows
            for (let wx = -w/2 + 1.5; wx < w/2 - 1; wx += 2.5) {
                const isLit = Math.random() > 0.5;
                const wMat = isLit ? windowMat : windowDarkMat;
                
                // Front
                const wGeo = new THREE.PlaneGeometry(1.2, 1.5);
                const win1 = new THREE.Mesh(wGeo, wMat);
                win1.position.set(x + wx, floorY, z + d/2 + 0.01);
                this.scene.add(win1);

                // Back
                const win2 = new THREE.Mesh(wGeo.clone(), wMat);
                win2.position.set(x + wx, floorY, z - d/2 - 0.01);
                win2.rotation.y = Math.PI;
                this.scene.add(win2);
            }
            
            // Side windows
            for (let wz = -d/2 + 1.5; wz < d/2 - 1; wz += 2.5) {
                const isLit = Math.random() > 0.5;
                const wMat = isLit ? windowMat : windowDarkMat;
                
                const wGeo = new THREE.PlaneGeometry(1.2, 1.5);
                const win1 = new THREE.Mesh(wGeo, wMat);
                win1.position.set(x + w/2 + 0.01, floorY, z + wz);
                win1.rotation.y = Math.PI / 2;
                this.scene.add(win1);

                const win2 = new THREE.Mesh(wGeo.clone(), wMat);
                win2.position.set(x - w/2 - 0.01, floorY, z + wz);
                win2.rotation.y = -Math.PI / 2;
                this.scene.add(win2);
            }
        }

        // Roof details
        const roofGeo = new THREE.BoxGeometry(w + 0.5, 0.3, d + 0.5);
        const roofMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
        const roof = new THREE.Mesh(roofGeo, roofMat);
        roof.position.set(x, h + 0.15, z);
        this.scene.add(roof);

        // Add cover points near buildings
        const dirs = [
            { dx: w/2 + 1.5, dz: 0 },
            { dx: -w/2 - 1.5, dz: 0 },
            { dx: 0, dz: d/2 + 1.5 },
            { dx: 0, dz: -d/2 - 1.5 },
        ];
        dirs.forEach(dir => {
            this.coverPoints.push(new THREE.Vector3(x + dir.dx, 0, z + dir.dz));
        });
    }

    _createCoverObjects() {
        const coverConfigs = [];
        
        // Cars / Vehicles
        const carPositions = [
            { x: -8, z: -3 }, { x: 12, z: 5 },
            { x: -20, z: -20 }, { x: 22, z: -22 },
            { x: -35, z: 15 }, { x: 38, z: -15 },
            { x: 5, z: 35 }, { x: -5, z: -38 },
        ];
        carPositions.forEach(pos => {
            this._createCar(pos.x, pos.z);
        });

        // Concrete barriers
        const barrierPositions = [
            { x: -5, z: -10, r: 0 }, { x: 5, z: 10, r: Math.PI/2 },
            { x: -20, z: 5, r: 0.3 }, { x: 20, z: -5, r: -0.3 },
            { x: -10, z: -30, r: 0 }, { x: 10, z: 30, r: Math.PI/4 },
            { x: -38, z: -25, r: 0 }, { x: 38, z: 25, r: 0 },
            { x: -3, z: -2, r: 0.5 }, { x: 3, z: 2, r: -0.5 },
        ];
        barrierPositions.forEach(pos => {
            this._createBarrier(pos.x, pos.z, pos.r);
        });

        // Sandbag bunkers
        const bunkerPositions = [
            { x: -12, z: 8 }, { x: 12, z: -8 },
            { x: -35, z: -35 }, { x: 35, z: 35 },
            { x: 0, z: -12 }, { x: 0, z: 12 },
        ];
        bunkerPositions.forEach(pos => {
            this._createSandbagBunker(pos.x, pos.z);
        });

        // Crates
        for (let i = 0; i < 20; i++) {
            const x = Utils.random(-50, 50);
            const z = Utils.random(-50, 50);
            // Don't place too close to spawn center
            if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
            this._createCrate(x, z);
        }
    }

    _createCar(x, z) {
        const rotation = Utils.random(0, Math.PI * 2);
        
        // Car body
        const bodyGeo = new THREE.BoxGeometry(4, 1.2, 2);
        const bodyColor = Utils.randomElement([0x884444, 0x446688, 0x888844, 0x666666, 0x448844]);
        const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.set(x, 0.6, z);
        body.rotation.y = rotation;
        body.castShadow = true;
        this.scene.add(body);

        // Car roof
        const roofGeo = new THREE.BoxGeometry(2, 0.8, 1.8);
        const roofMat = new THREE.MeshLambertMaterial({ color: bodyColor });
        const roof = new THREE.Mesh(roofGeo, roofMat);
        roof.position.set(x, 1.6, z);
        roof.rotation.y = rotation;
        this.scene.add(roof);

        // Wheels
        const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 8);
        const wheelMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
        
        const offsets = [
            {dx: 1.3, dz: 1}, {dx: 1.3, dz: -1},
            {dx: -1.3, dz: 1}, {dx: -1.3, dz: -1}
        ];
        offsets.forEach(off => {
            const wheel = new THREE.Mesh(wheelGeo, wheelMat);
            const cos = Math.cos(rotation);
            const sin = Math.sin(rotation);
            wheel.position.set(
                x + off.dx * cos - off.dz * sin,
                0.3,
                z + off.dx * sin + off.dz * cos
            );
            wheel.rotation.x = Math.PI / 2;
            this.scene.add(wheel);
        });

        // Collider (approximate)
        this.colliders.push({
            minX: x - 2.5, maxX: x + 2.5,
            minY: 0, maxY: 2,
            minZ: z - 1.5, maxZ: z + 1.5,
            type: 'car'
        });

        this.coverPoints.push(new THREE.Vector3(x + 3, 0, z));
        this.coverPoints.push(new THREE.Vector3(x - 3, 0, z));
    }

    _createBarrier(x, z, rotation) {
        const barrierGeo = new THREE.BoxGeometry(3, 1.2, 0.5);
        const barrierMat = new THREE.MeshLambertMaterial({ color: 0x888888 });
        const barrier = new THREE.Mesh(barrierGeo, barrierMat);
        barrier.position.set(x, 0.6, z);
        barrier.rotation.y = rotation;
        barrier.castShadow = true;
        this.scene.add(barrier);

        // Yellow/black stripes
        const stripeGeo = new THREE.PlaneGeometry(3, 0.15);
        const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
        const stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.set(x, 1.15, z + 0.26);
        stripe.rotation.y = rotation;
        this.scene.add(stripe);

        const hw = 1.5, hd = 0.25;
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        
        this.colliders.push({
            minX: x - Math.abs(hw * cos) - Math.abs(hd * sin),
            maxX: x + Math.abs(hw * cos) + Math.abs(hd * sin),
            minY: 0, maxY: 1.2,
            minZ: z - Math.abs(hw * sin) - Math.abs(hd * cos),
            maxZ: z + Math.abs(hw * sin) + Math.abs(hd * cos),
            type: 'barrier'
        });

        this.coverPoints.push(new THREE.Vector3(x, 0, z));
    }

    _createSandbagBunker(x, z) {
        const sandbagMat = new THREE.MeshLambertMaterial({ color: 0x8B7355 });
        
        // U-shaped sandbag wall
        const walls = [
            { dx: 0, dz: -1.5, w: 4, h: 1.2, d: 0.6 },     // back
            { dx: -1.7, dz: 0, w: 0.6, h: 1.2, d: 3.6 },   // left
            { dx: 1.7, dz: 0, w: 0.6, h: 1.2, d: 3.6 },    // right
        ];

        walls.forEach(w => {
            const geo = new THREE.BoxGeometry(w.w, w.h, w.d);
            const mesh = new THREE.Mesh(geo, sandbagMat);
            mesh.position.set(x + w.dx, w.h / 2, z + w.dz);
            mesh.castShadow = true;
            this.scene.add(mesh);

            this.colliders.push({
                minX: x + w.dx - w.w/2, maxX: x + w.dx + w.w/2,
                minY: 0, maxY: w.h,
                minZ: z + w.dz - w.d/2, maxZ: z + w.dz + w.d/2,
                type: 'sandbag'
            });
        });

        this.coverPoints.push(new THREE.Vector3(x, 0, z));
    }

    _createCrate(x, z) {
        const size = Utils.random(0.8, 1.5);
        const crateGeo = new THREE.BoxGeometry(size, size, size);
        const crateMat = new THREE.MeshLambertMaterial({ color: 0x8B6914 });
        const crate = new THREE.Mesh(crateGeo, crateMat);
        crate.position.set(x, size / 2, z);
        crate.rotation.y = Utils.random(0, Math.PI);
        crate.castShadow = true;
        this.scene.add(crate);

        this.colliders.push({
            minX: x - size/2, maxX: x + size/2,
            minY: 0, maxY: size,
            minZ: z - size/2, maxZ: z + size/2,
            type: 'crate'
        });
    }

    _createProps() {
        // Street lights
        const lightPositions = [
            { x: -4, z: -15 }, { x: 4, z: -30 },
            { x: -4, z: 15 }, { x: 4, z: 30 },
            { x: -15, z: -4 }, { x: -30, z: 4 },
            { x: 15, z: -4 }, { x: 30, z: 4 },
        ];
        lightPositions.forEach(pos => {
            this._createStreetLight(pos.x, pos.z);
        });

        // Barrels scattered
        for (let i = 0; i < 15; i++) {
            const x = Utils.random(-48, 48);
            const z = Utils.random(-48, 48);
            this._createBarrel(x, z);
        }
    }

    _createStreetLight(x, z) {
        // Pole
        const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 6, 6);
        const poleMat = new THREE.MeshLambertMaterial({ color: 0x444444 });
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(x, 3, z);
        this.scene.add(pole);

        // Light fixture
        const fixGeo = new THREE.BoxGeometry(0.6, 0.15, 0.3);
        const fixMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });
        const fixture = new THREE.Mesh(fixGeo, fixMat);
        fixture.position.set(x, 6, z);
        this.scene.add(fixture);

        // Actual light
        const light = new THREE.PointLight(0xffddaa, 0.8, 15);
        light.position.set(x, 5.8, z);
        this.scene.add(light);

        this.colliders.push({
            minX: x - 0.15, maxX: x + 0.15,
            minY: 0, maxY: 6,
            minZ: z - 0.15, maxZ: z + 0.15,
            type: 'prop'
        });
    }

    _createBarrel(x, z) {
        const barrelGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 8);
        const isExplosive = Math.random() > 0.7;
        const barrelMat = new THREE.MeshLambertMaterial({ 
            color: isExplosive ? 0xcc4444 : 0x556655 
        });
        const barrel = new THREE.Mesh(barrelGeo, barrelMat);
        barrel.position.set(x, 0.6, z);
        barrel.castShadow = true;
        this.scene.add(barrel);

        this.colliders.push({
            minX: x - 0.4, maxX: x + 0.4,
            minY: 0, maxY: 1.2,
            minZ: z - 0.4, maxZ: z + 0.4,
            type: isExplosive ? 'explosive_barrel' : 'barrel',
            health: isExplosive ? 30 : undefined,
            position: new THREE.Vector3(x, 0.6, z),
            mesh: barrel
        });
    }

    _createBoundaryWalls() {
        const half = this.mapSize / 2;
        const wallHeight = 8;
        const wallMat = new THREE.MeshLambertMaterial({ color: 0x445566 });

        const walls = [
            { x: 0, z: -half, w: this.mapSize, d: 1 },
            { x: 0, z: half, w: this.mapSize, d: 1 },
            { x: -half, z: 0, w: 1, d: this.mapSize },
            { x: half, z: 0, w: 1, d: this.mapSize },
        ];

        walls.forEach(w => {
            const geo = new THREE.BoxGeometry(w.w, wallHeight, w.d);
            const mesh = new THREE.Mesh(geo, wallMat);
            mesh.position.set(w.x, wallHeight / 2, w.z);
            this.scene.add(mesh);

            this.colliders.push({
                minX: w.x - w.w/2, maxX: w.x + w.w/2,
                minY: 0, maxY: wallHeight,
                minZ: w.z - w.d/2, maxZ: w.z + w.d/2,
                type: 'wall'
            });
        });
    }

    _createLighting() {
        // Ambient light
        const ambient = new THREE.AmbientLight(0x334455, 0.6);
        this.scene.add(ambient);

        // Directional (moon/sun) light
        const dirLight = new THREE.DirectionalLight(0x8899bb, 0.8);
        dirLight.position.set(-30, 50, 20);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 200;
        dirLight.shadow.camera.left = -60;
        dirLight.shadow.camera.right = 60;
        dirLight.shadow.camera.top = 60;
        dirLight.shadow.camera.bottom = -60;
        this.scene.add(dirLight);

        // Hemisphere light for nicer shading
        const hemiLight = new THREE.HemisphereLight(0x445566, 0x222211, 0.5);
        this.scene.add(hemiLight);
    }

    _generateNavPoints() {
        // Create a grid of navigation points
        const step = 8;
        const half = this.mapSize / 2 - 5;
        
        for (let x = -half; x <= half; x += step) {
            for (let z = -half; z <= half; z += step) {
                // Check if point is inside a building
                let blocked = false;
                for (const col of this.colliders) {
                    if (col.type === 'building' && 
                        x >= col.minX - 1 && x <= col.maxX + 1 &&
                        z >= col.minZ - 1 && z <= col.maxZ + 1) {
                        blocked = true;
                        break;
                    }
                }
                if (!blocked) {
                    this.navPoints.push(new THREE.Vector3(x, 0, z));
                }
            }
        }
    }

    _generateSpawnPoints() {
        const spawns = [
            { x: -45, z: -45 }, { x: 45, z: -45 },
            { x: -45, z: 45 }, { x: 45, z: 45 },
            { x: 0, z: -40 }, { x: 0, z: 40 },
            { x: -40, z: 0 }, { x: 40, z: 0 },
            { x: -25, z: -25 }, { x: 25, z: 25 },
            { x: 25, z: -25 }, { x: -25, z: 25 },
            { x: -10, z: -35 }, { x: 10, z: 35 },
            { x: -35, z: 10 }, { x: 35, z: -10 },
        ];
        // Only add spawns that are NOT inside buildings
        spawns.forEach(s => {
            const spawnPos = new THREE.Vector3(s.x, 1, s.z);
            // Check if spawn is inside a building (with 2 unit clearance)
            let isValid = true;
            for (const col of this.colliders) {
                if (col.type === 'building') {
                    if (s.x >= col.minX - 2 && s.x <= col.maxX + 2 &&
                        s.z >= col.minZ - 2 && s.z <= col.maxZ + 2) {
                        isValid = false;
                        break;
                    }
                }
            }
            if (isValid) {
                this.spawnPoints.push(spawnPos);
            }
        });
        // Ensure we have at least 8 spawn points (fallback to navPoints if needed)
        if (this.spawnPoints.length < 8) {
            for (let i = this.spawnPoints.length; i < 8 && i < this.navPoints.length; i++) {
                const np = this.navPoints[i].clone();
                np.y = 1;
                this.spawnPoints.push(np);
            }
        }
    }

    _createPickups() {
        const pickupTypes = ['health', 'shield', 'ammo', 'weapon'];
        const pickupColors = {
            health: 0xff4444,
            shield: 0x4488ff,
            ammo: 0xffaa00,
            weapon: 0x00ff88
        };

        for (let i = 0; i < 20; i++) {
            const type = Utils.randomElement(pickupTypes);
            const pos = Utils.randomElement(this.navPoints).clone();
            pos.y = 0.5;

            const geo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
            const mat = new THREE.MeshBasicMaterial({
                color: pickupColors[type],
                transparent: true,
                opacity: 0.7
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(pos);
            this.scene.add(mesh);

            // Glow
            const glowGeo = new THREE.SphereGeometry(0.8, 8, 8);
            const glowMat = new THREE.MeshBasicMaterial({
                color: pickupColors[type],
                transparent: true,
                opacity: 0.15
            });
            const glow = new THREE.Mesh(glowGeo, glowMat);
            glow.position.copy(pos);
            this.scene.add(glow);

            this.pickups.push({
                type: type,
                position: pos,
                mesh: mesh,
                glow: glow,
                active: true,
                respawnTime: 30,
                respawnTimer: 0
            });
        }
    }

    // Add a player-built structure (Fortnite-style)
    addBuildPiece(type, position, rotation) {
        let geo, w, h, d;
        
        switch(type) {
            case 'wall':
                w = 4; h = 3; d = 0.2;
                geo = new THREE.BoxGeometry(w, h, d);
                break;
            case 'ramp':
                w = 4; h = 0.2; d = 4;
                geo = new THREE.BoxGeometry(w, h, d);
                break;
            case 'floor':
                w = 4; h = 0.2; d = 4;
                geo = new THREE.BoxGeometry(w, h, d);
                break;
            case 'roof':
                w = 4; h = 0.2; d = 4;
                geo = new THREE.BoxGeometry(w, h, d);
                break;
            default:
                return null;
        }

        const mat = new THREE.MeshLambertMaterial({
            color: 0x4488cc,
            transparent: true,
            opacity: 0.7
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.rotation.y = rotation;
        
        if (type === 'ramp') {
            mesh.rotation.x = -Math.PI / 6;
            mesh.position.y = 1.5;
        } else if (type === 'wall') {
            mesh.position.y = h / 2;
        } else if (type === 'floor') {
            mesh.position.y = 3;
        } else if (type === 'roof') {
            mesh.position.y = 6;
            mesh.rotation.x = Math.PI / 8;
        }

        mesh.castShadow = true;
        this.scene.add(mesh);

        const piece = {
            type,
            mesh,
            health: 150,
            maxHealth: 150,
            position: mesh.position.clone()
        };

        // Add collider
        const col = {
            minX: mesh.position.x - w/2,
            maxX: mesh.position.x + w/2,
            minY: mesh.position.y - h/2,
            maxY: mesh.position.y + h/2,
            minZ: mesh.position.z - d/2,
            maxZ: mesh.position.z + d/2,
            type: 'build',
            piece: piece
        };
        this.colliders.push(col);
        piece.collider = col;

        this.buildPieces.push(piece);
        return piece;
    }

    // Remove a build piece
    removeBuildPiece(piece) {
        this.scene.remove(piece.mesh);
        piece.mesh.geometry.dispose();
        piece.mesh.material.dispose();
        
        const colIdx = this.colliders.indexOf(piece.collider);
        if (colIdx !== -1) this.colliders.splice(colIdx, 1);
        
        const idx = this.buildPieces.indexOf(piece);
        if (idx !== -1) this.buildPieces.splice(idx, 1);
    }

    // Check collision for a character at position
    checkCollision(pos, radius = 0.4, height = 1.8) {
        const playerBox = {
            minX: pos.x - radius,
            maxX: pos.x + radius,
            minY: pos.y,
            maxY: pos.y + height,
            minZ: pos.z - radius,
            maxZ: pos.z + radius
        };

        for (const col of this.colliders) {
            if (Utils.aabbCollision(playerBox, col)) {
                return col;
            }
        }
        return null;
    }

    // Raycast for shooting - returns hit info
    raycast(origin, direction, maxDist = 200) {
        let closestHit = null;
        let closestDist = maxDist;

        for (const col of this.colliders) {
            const dist = Utils.raycastAABB(origin, direction, col);
            if (dist !== null && dist < closestDist) {
                closestDist = dist;
                const hitPoint = origin.clone().add(direction.clone().multiplyScalar(dist));
                closestHit = {
                    distance: dist,
                    point: hitPoint,
                    collider: col,
                    normal: this._getHitNormal(hitPoint, col)
                };
            }
        }

        return closestHit;
    }

    _getHitNormal(point, box) {
        const eps = 0.1;
        if (Math.abs(point.x - box.minX) < eps) return new THREE.Vector3(-1, 0, 0);
        if (Math.abs(point.x - box.maxX) < eps) return new THREE.Vector3(1, 0, 0);
        if (Math.abs(point.y - box.minY) < eps) return new THREE.Vector3(0, -1, 0);
        if (Math.abs(point.y - box.maxY) < eps) return new THREE.Vector3(0, 1, 0);
        if (Math.abs(point.z - box.minZ) < eps) return new THREE.Vector3(0, 0, -1);
        if (Math.abs(point.z - box.maxZ) < eps) return new THREE.Vector3(0, 0, 1);
        return new THREE.Vector3(0, 1, 0);
    }

    // Update pickups (floating animation, respawn timers)
    update(dt) {
        const time = performance.now() * 0.001;
        
        for (const pickup of this.pickups) {
            if (pickup.active) {
                pickup.mesh.rotation.y += dt * 2;
                pickup.mesh.position.y = 0.5 + Math.sin(time * 2 + pickup.position.x) * 0.15;
                pickup.glow.scale.setScalar(1 + Math.sin(time * 3) * 0.2);
            } else {
                pickup.respawnTimer -= dt;
                if (pickup.respawnTimer <= 0) {
                    pickup.active = true;
                    pickup.mesh.visible = true;
                    pickup.glow.visible = true;
                }
            }
        }
    }

    collectPickup(pickup) {
        pickup.active = false;
        pickup.mesh.visible = false;
        pickup.glow.visible = false;
        pickup.respawnTimer = pickup.respawnTime;
    }

    getRandomSpawnPoint() {
        return Utils.randomElement(this.spawnPoints).clone();
    }

    getRandomNavPoint() {
        return Utils.randomElement(this.navPoints).clone();
    }

    getNearestCoverPoint(pos) {
        let nearest = null;
        let nearestDist = Infinity;
        for (const cp of this.coverPoints) {
            const d = Utils.distance3D(pos, cp);
            if (d < nearestDist) {
                nearestDist = d;
                nearest = cp;
            }
        }
        return nearest;
    }
}
