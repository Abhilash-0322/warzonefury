/* ==========================================
   WARZONE FURY - Player Controller
   First-person camera, movement, shooting
   ========================================== */

class Player {
    constructor(camera, scene, gameMap) {
        this.camera = camera;
        this.scene = scene;
        this.map = gameMap;

        // Transform
        this.position = new THREE.Vector3(0, 1.7, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.rotation = { x: 0, y: 0 }; // pitch, yaw

        // State
        this.health = 100;
        this.maxHealth = 100;
        this.shield = 100;
        this.maxShield = 100;
        this.isDead = false;
        this.isGrounded = true;
        this.isCrouching = false;
        this.isSprinting = false;
        this.isADS = false;
        this.isFiring = false;
        this.isBuilding = false;
        this.buildType = 'wall';

        // Movement settings
        this.walkSpeed = 8;
        this.sprintSpeed = 13;
        this.crouchSpeed = 4;
        this.jumpForce = 8;
        this.gravity = 20;
        this.standHeight = 1.7;
        this.crouchHeight = 1.0;
        this.currentHeight = 1.7;
        this.sensitivity = 0.002;

        // Stats
        this.kills = 0;
        this.deaths = 0;
        this.score = 0;
        this.killStreak = 0;
        this.bestStreak = 0;
        this.shotsFired = 0;
        this.shotsHit = 0;
        this.name = 'You';

        // Materials for building
        this.materials = {
            wood: 500,
            stone: 300,
            metal: 200
        };

        // Input state
        this.keys = {};
        this.mouseDown = false;
        this.mouseDelta = { x: 0, y: 0 };

        // Weapon
        this.weaponManager = new WeaponManager();
        this.weaponGroup = new THREE.Group();
        
        // Head bob
        this.bobTime = 0;
        this.bobAmount = 0;

        // Footstep timer
        this.footstepTimer = 0;
        this.footstepInterval = 0.4;

        // Grenade handling
        this.thrownGrenades = [];

        this._setupInput();
    }

    _setupInput() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            
            // Weapon switching
            if (e.code === 'Digit1') this.weaponManager.switchWeapon(0);
            if (e.code === 'Digit2') this.weaponManager.switchWeapon(1);
            if (e.code === 'Digit3') this.weaponManager.switchWeapon(2);
            if (e.code === 'Digit4') this.weaponManager.switchWeapon(3);
            
            // Reload
            if (e.code === 'KeyR') this.reload();
            
            // Crouch toggle
            if (e.code === 'KeyC') this.isCrouching = !this.isCrouching;
            
            // Build mode toggle
            if (e.code === 'KeyB') {
                this.isBuilding = !this.isBuilding;
                if (!this.isBuilding) {
                    document.getElementById('build-mode').classList.add('hidden');
                }
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        document.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouseDown = true;
            if (e.button === 2) this.isADS = true;
        });

        document.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouseDown = false;
            if (e.button === 2) this.isADS = false;
        });

        document.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement) {
                this.mouseDelta.x += e.movementX;
                this.mouseDelta.y += e.movementY;
            }
        });

        document.addEventListener('wheel', (e) => {
            // Scroll weapon switch
            if (e.deltaY > 0) {
                const next = (this.weaponManager.currentSlot + 1) % this.weaponManager.slots.length;
                this.weaponManager.switchWeapon(next);
            } else {
                const prev = (this.weaponManager.currentSlot - 1 + this.weaponManager.slots.length) % this.weaponManager.slots.length;
                this.weaponManager.switchWeapon(prev);
            }
        });
    }

    init(loadout) {
        this.weaponManager.equipLoadout(loadout);
        this.weaponGroup.add(this.weaponManager.weaponGroup);
        
        // Position weapon in view
        this.weaponGroup.position.set(0.2, -0.15, -0.3);
        this.camera.add(this.weaponGroup);
        this.scene.add(this.camera);
    }

    spawn(position) {
        this.position.copy(position);
        this.position.y = this.standHeight;
        this.velocity.set(0, 0, 0);
        this.health = this.maxHealth;
        this.shield = this.maxShield;
        this.isDead = false;
        this.isCrouching = false;
        this.killStreak = 0;
        
        // Refill ammo
        this.weaponManager.slots.forEach(w => {
            w.currentAmmo = w.def.magSize;
            w.reserveAmmo = w.def.reserveAmmo;
            w.isReloading = false;
        });
        this.weaponManager.switchWeapon(0);
    }

    update(dt) {
        if (this.isDead) return;

        this._handleMouseLook(dt);
        this._handleMovement(dt);
        this._handleShooting(dt);
        this._handleBuildMode(dt);
        this._updateGrenades(dt);
        this._updateWeapon(dt);
        this._updateCamera(dt);
        this._checkPickups();
    }

    _handleMouseLook(dt) {
        const sens = this.sensitivity;
        this.rotation.y -= this.mouseDelta.x * sens;
        this.rotation.x -= this.mouseDelta.y * sens;
        this.rotation.x = Utils.clamp(this.rotation.x, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
        
        this.mouseDelta.x = 0;
        this.mouseDelta.y = 0;
    }

    _handleMovement(dt) {
        // Sprint check
        this.isSprinting = this.keys['ShiftLeft'] && !this.isCrouching && !this.isADS;
        if (this.isSprinting && this.isFiring) this.isSprinting = false;

        // Movement direction
        const forward = new THREE.Vector3(
            -Math.sin(this.rotation.y),
            0,
            -Math.cos(this.rotation.y)
        );
        const right = new THREE.Vector3(
            Math.cos(this.rotation.y),
            0,
            -Math.sin(this.rotation.y)
        );

        const moveDir = new THREE.Vector3(0, 0, 0);
        if (this.keys['KeyW']) moveDir.add(forward);
        if (this.keys['KeyS']) moveDir.sub(forward);
        if (this.keys['KeyA']) moveDir.sub(right);
        if (this.keys['KeyD']) moveDir.add(right);
        
        if (moveDir.length() > 0) moveDir.normalize();

        // Speed
        let speed = this.walkSpeed;
        if (this.isSprinting) speed = this.sprintSpeed;
        if (this.isCrouching) speed = this.crouchSpeed;
        if (this.isADS) speed *= this.weaponManager.getCurrentWeapon().def.adsSpeedMult;
        speed *= this.weaponManager.getCurrentWeapon().def.moveSpeedMult;

        // Apply horizontal movement
        const targetVelX = moveDir.x * speed;
        const targetVelZ = moveDir.z * speed;
        
        this.velocity.x = Utils.lerp(this.velocity.x, targetVelX, 15 * dt);
        this.velocity.z = Utils.lerp(this.velocity.z, targetVelZ, 15 * dt);

        // Jump
        if (this.keys['Space'] && this.isGrounded) {
            this.velocity.y = this.jumpForce;
            this.isGrounded = false;
            GameAudio.play('jump', 0.3);
        }

        // Apply gravity
        if (!this.isGrounded) {
            this.velocity.y -= this.gravity * dt;
        }

        // Crouch height
        const targetHeight = this.isCrouching ? this.crouchHeight : this.standHeight;
        this.currentHeight = Utils.lerp(this.currentHeight, targetHeight, 10 * dt);

        // Move with collision
        const newPos = this.position.clone();
        newPos.x += this.velocity.x * dt;
        newPos.y += this.velocity.y * dt;
        newPos.z += this.velocity.z * dt;

        // Horizontal collision - check both axes together first
        const testPosBoth = new THREE.Vector3(newPos.x, this.position.y - this.currentHeight + 0.5, newPos.z);
        if (this.map.checkCollision(testPosBoth, 0.4, this.currentHeight)) {
            // Try X only
            const testPosX = new THREE.Vector3(newPos.x, this.position.y - this.currentHeight + 0.5, this.position.z);
            if (this.map.checkCollision(testPosX, 0.4, this.currentHeight)) {
                newPos.x = this.position.x;
                this.velocity.x = 0;
            } else {
                // X is okay, Z is blocked
                newPos.z = this.position.z;
                this.velocity.z = 0;
            }

            // Try Z only
            const testPosZ = new THREE.Vector3(this.position.x, this.position.y - this.currentHeight + 0.5, newPos.z);
            if (this.map.checkCollision(testPosZ, 0.4, this.currentHeight)) {
                newPos.z = this.position.z;
                this.velocity.z = 0;
            } else if (newPos.x === this.position.x) {
                // Z is okay but X was blocked, allow sliding along Z
                newPos.x = this.position.x;
            }
        }

        // Push out if somehow stuck inside collision (safety check)
        const finalCheck = new THREE.Vector3(newPos.x, this.position.y - this.currentHeight + 0.5, newPos.z);
        if (this.map.checkCollision(finalCheck, 0.4, this.currentHeight)) {
            // Try to push player out in the direction they came from
            const pushX = Math.sign(this.position.x - newPos.x) * 0.5;
            const pushZ = Math.sign(this.position.z - newPos.z) * 0.5;
            newPos.x = this.position.x + pushX;
            newPos.z = this.position.z + pushZ;
            this.velocity.x = 0;
            this.velocity.z = 0;
        }

        // Vertical / ground check
        if (newPos.y < this.currentHeight) {
            newPos.y = this.currentHeight;
            this.velocity.y = 0;
            if (!this.isGrounded) {
                GameAudio.play('land', 0.2);
            }
            this.isGrounded = true;
        }

        // Map boundaries
        const half = this.map.mapSize / 2 - 1;
        newPos.x = Utils.clamp(newPos.x, -half, half);
        newPos.z = Utils.clamp(newPos.z, -half, half);

        this.position.copy(newPos);

        // Footsteps
        const isMoving = moveDir.length() > 0 && this.isGrounded;
        if (isMoving) {
            this.footstepTimer += dt;
            const interval = this.isSprinting ? 0.3 : 0.45;
            if (this.footstepTimer >= interval) {
                this.footstepTimer = 0;
                GameAudio.play('footstep', this.isSprinting ? 0.15 : 0.1, Utils.random(0.8, 1.2));
            }
        }
    }

    _handleShooting(dt) {
        const weapon = this.weaponManager.getCurrentWeapon();
        this.isFiring = false;

        if (this.mouseDown && !this.isBuilding) {
            if (weapon.def.auto || !this._wasFiring) {
                if (weapon.canFire()) {
                    this.isFiring = true;
                    this._fireWeapon(weapon);
                } else if (weapon.currentAmmo === 0 && !weapon.isReloading) {
                    GameAudio.play('empty', 0.3);
                    this.reload();
                }
            }
        }
        this._wasFiring = this.mouseDown;
    }

    _fireWeapon(weapon) {
        if (!weapon.fire()) return;

        this.shotsFired++;

        if (weapon.def.isThrowable) {
            this._throwGrenade(weapon);
            return;
        }

        // Play sound
        GameAudio.play(weapon.def.sound, 0.5);

        // Get firing direction
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyEuler(new THREE.Euler(this.rotation.x, this.rotation.y, 0, 'YXZ'));

        const pellets = weapon.def.pellets || 1;
        
        for (let p = 0; p < pellets; p++) {
            // Apply spread
            const spreadVec = weapon.getSpreadVector();
            const fireDir = dir.clone();
            fireDir.x += spreadVec.x;
            fireDir.y += spreadVec.y;
            fireDir.normalize();

            // Apply recoil to camera
            this.rotation.x += weapon.def.recoil * Utils.random(0.5, 1);
            this.rotation.y += weapon.def.recoil * Utils.random(-0.3, 0.3);

            // Create muzzle flash
            const muzzlePos = this.position.clone();
            muzzlePos.y -= 0.1;
            muzzlePos.add(fireDir.clone().multiplyScalar(1));

            if (window.game && window.game.particles) {
                window.game.particles.createMuzzleFlash(muzzlePos, fireDir);
            }

            // Raycast for hits
            const rayOrigin = this.position.clone();
            const result = { direction: fireDir, origin: rayOrigin };
            
            // Check bot hits first
            if (window.game) {
                const botHit = window.game.checkBotHit(rayOrigin, fireDir, weapon.def.range);
                if (botHit) {
                    this.shotsHit++;
                    const damage = weapon.def.damage * (botHit.headshot ? weapon.def.headshotMult : 1);
                    window.game.damageBot(botHit.bot, damage, botHit.headshot);
                    
                    // Bullet trail to hit point
                    if (window.game.particles) {
                        window.game.particles.createBulletTrail(muzzlePos, botHit.point);
                        window.game.particles.createBloodEffect(botHit.point);
                    }
                    continue;
                }
            }

            // Map raycast
            const mapHit = this.map.raycast(rayOrigin, fireDir, weapon.def.range);
            if (mapHit) {
                if (window.game && window.game.particles) {
                    window.game.particles.createBulletTrail(muzzlePos, mapHit.point);
                    window.game.particles.createBulletImpact(mapHit.point, mapHit.normal);
                }

                // Check explosive barrels
                if (mapHit.collider.type === 'explosive_barrel' && mapHit.collider.health !== undefined) {
                    mapHit.collider.health -= weapon.def.damage;
                    if (mapHit.collider.health <= 0 && mapHit.collider.mesh) {
                        if (window.game && window.game.particles) {
                            window.game.particles.createExplosion(mapHit.collider.position);
                        }
                        GameAudio.play('explosion', 0.7);
                        this.scene.remove(mapHit.collider.mesh);
                        mapHit.collider.mesh = null;
                        mapHit.collider.type = 'debris';
                        
                        // Damage nearby bots
                        if (window.game) {
                            window.game.explosionDamage(mapHit.collider.position, 8, 100);
                        }
                    }
                }

                // Damage build pieces
                if (mapHit.collider.type === 'build' && mapHit.collider.piece) {
                    mapHit.collider.piece.health -= weapon.def.damage;
                    if (mapHit.collider.piece.health <= 0) {
                        if (window.game && window.game.particles) {
                            window.game.particles.createBuildEffect(mapHit.collider.piece.position);
                        }
                        this.map.removeBuildPiece(mapHit.collider.piece);
                    }
                }
            } else {
                // Trail into the distance
                const endPoint = muzzlePos.clone().add(fireDir.clone().multiplyScalar(weapon.def.range));
                if (window.game && window.game.particles) {
                    window.game.particles.createBulletTrail(muzzlePos, endPoint);
                }
            }
        }
    }

    _throwGrenade(weapon) {
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyEuler(new THREE.Euler(this.rotation.x, this.rotation.y, 0, 'YXZ'));

        const grenadeGeo = new THREE.SphereGeometry(0.08, 6, 6);
        const grenadeMat = new THREE.MeshLambertMaterial({ color: 0x445544 });
        const grenadeMesh = new THREE.Mesh(grenadeGeo, grenadeMat);
        grenadeMesh.position.copy(this.position);
        this.scene.add(grenadeMesh);

        const vel = dir.clone().multiplyScalar(weapon.def.throwForce);
        vel.y += 5;

        this.thrownGrenades.push({
            mesh: grenadeMesh,
            velocity: vel,
            fuseTime: weapon.def.fuseTime,
            blastRadius: weapon.def.blastRadius,
            damage: weapon.def.damage
        });
    }

    _updateGrenades(dt) {
        for (let i = this.thrownGrenades.length - 1; i >= 0; i--) {
            const g = this.thrownGrenades[i];
            
            g.velocity.y -= 15 * dt;
            g.mesh.position.add(g.velocity.clone().multiplyScalar(dt));
            g.mesh.rotation.x += dt * 5;

            // Bounce off ground
            if (g.mesh.position.y < 0.1) {
                g.mesh.position.y = 0.1;
                g.velocity.y *= -0.4;
                g.velocity.x *= 0.7;
                g.velocity.z *= 0.7;
            }

            g.fuseTime -= dt;
            if (g.fuseTime <= 0) {
                // Explode
                if (window.game && window.game.particles) {
                    window.game.particles.createExplosion(g.mesh.position);
                }
                GameAudio.play('explosion', 0.8);
                
                // Damage
                if (window.game) {
                    window.game.explosionDamage(g.mesh.position, g.blastRadius, g.damage);
                }

                // Self-damage
                const selfDist = Utils.distance3D(this.position, g.mesh.position);
                if (selfDist < g.blastRadius) {
                    const dmg = g.damage * (1 - selfDist / g.blastRadius);
                    this.takeDamage(dmg, 'self');
                }

                this.scene.remove(g.mesh);
                this.thrownGrenades.splice(i, 1);
            }
        }
    }

    _handleBuildMode(dt) {
        if (!this.isBuilding) return;

        if (this.mouseDown) {
            // Place build piece
            const dir = new THREE.Vector3(0, 0, -1);
            dir.applyEuler(new THREE.Euler(this.rotation.x, this.rotation.y, 0, 'YXZ'));

            const buildPos = this.position.clone().add(dir.multiplyScalar(4));
            buildPos.y = 0;

            // Snap to grid
            buildPos.x = Math.round(buildPos.x / 4) * 4;
            buildPos.z = Math.round(buildPos.z / 4) * 4;

            const matCost = 10;
            if (this.materials.wood >= matCost) {
                this.materials.wood -= matCost;
                this.map.addBuildPiece(this.buildType, buildPos, this.rotation.y);
                GameAudio.play('build', 0.4);
                if (window.game && window.game.particles) {
                    window.game.particles.createBuildEffect(buildPos);
                }
                this.mouseDown = false; // prevent rapid placing
            }
        }
    }

    _updateWeapon(dt) {
        const isMoving = this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z > 0.1;
        this.weaponManager.update(dt, this.isFiring, isMoving, this.isSprinting);

        const weapon = this.weaponManager.getCurrentWeapon();
        weapon.isADS = this.isADS;
    }

    _updateCamera(dt) {
        // Set camera position
        this.camera.position.copy(this.position);

        // Camera rotation
        this.camera.rotation.set(0, 0, 0);
        this.camera.rotateY(this.rotation.y);
        this.camera.rotateX(this.rotation.x);

        // Head bob when moving
        const isMoving = Math.abs(this.velocity.x) > 0.5 || Math.abs(this.velocity.z) > 0.5;
        if (isMoving && this.isGrounded) {
            const bobSpeed = this.isSprinting ? 14 : 10;
            this.bobTime += dt * bobSpeed;
            this.bobAmount = Utils.lerp(this.bobAmount, 1, 5 * dt);
        } else {
            this.bobAmount = Utils.lerp(this.bobAmount, 0, 5 * dt);
        }

        const bob = this.bobAmount * 0.03;
        this.camera.position.y += Math.sin(this.bobTime) * bob;
        this.camera.position.x += Math.sin(this.bobTime * 0.5) * bob * 0.5;

        // ADS zoom
        const weapon = this.weaponManager.getCurrentWeapon();
        const targetFov = this.isADS ? weapon.def.adsFov : (window.game ? window.game.settings.fov : 90);
        this.camera.fov = Utils.lerp(this.camera.fov, targetFov, 10 * dt);
        this.camera.updateProjectionMatrix();

        // ADS weapon position
        if (this.isADS && !weapon.def.isMelee && !weapon.def.isThrowable) {
            this.weaponGroup.position.x = Utils.lerp(this.weaponGroup.position.x, 0, 10 * dt);
            this.weaponGroup.position.y = Utils.lerp(this.weaponGroup.position.y, -0.08, 10 * dt);
            this.weaponGroup.position.z = Utils.lerp(this.weaponGroup.position.z, -0.2, 10 * dt);
        } else {
            this.weaponGroup.position.x = Utils.lerp(this.weaponGroup.position.x, 0.2, 8 * dt);
            this.weaponGroup.position.y = Utils.lerp(this.weaponGroup.position.y, -0.15, 8 * dt);
            this.weaponGroup.position.z = Utils.lerp(this.weaponGroup.position.z, -0.3, 8 * dt);
        }
    }

    _checkPickups() {
        for (const pickup of this.map.pickups) {
            if (!pickup.active) continue;
            
            const dist = Utils.distance3D(this.position, pickup.position);
            if (dist < 2) {
                switch (pickup.type) {
                    case 'health':
                        if (this.health < this.maxHealth) {
                            this.health = Math.min(this.health + 25, this.maxHealth);
                            this.map.collectPickup(pickup);
                            GameAudio.play('pickup', 0.3);
                            if (window.game) window.game.ui.showPickup('+25 Health');
                        }
                        break;
                    case 'shield':
                        if (this.shield < this.maxShield) {
                            this.shield = Math.min(this.shield + 25, this.maxShield);
                            this.map.collectPickup(pickup);
                            GameAudio.play('pickup', 0.3);
                            if (window.game) window.game.ui.showPickup('+25 Shield');
                        }
                        break;
                    case 'ammo':
                        this.weaponManager.getCurrentWeapon().addAmmo(30);
                        this.map.collectPickup(pickup);
                        GameAudio.play('pickup', 0.3);
                        if (window.game) window.game.ui.showPickup('+30 Ammo');
                        break;
                    case 'weapon':
                        // Random weapon pickup
                        this.weaponManager.getCurrentWeapon().addAmmo(60);
                        this.map.collectPickup(pickup);
                        GameAudio.play('pickup', 0.3);
                        if (window.game) window.game.ui.showPickup('Ammo Crate');
                        break;
                }
            }
        }
    }

    reload() {
        const weapon = this.weaponManager.getCurrentWeapon();
        if (weapon.startReload()) {
            GameAudio.play('reload', 0.4);
        }
    }

    takeDamage(amount, attackerName) {
        if (this.isDead) return;

        // Shield absorbs first
        if (this.shield > 0) {
            const shieldDmg = Math.min(this.shield, amount);
            this.shield -= shieldDmg;
            amount -= shieldDmg;
        }

        this.health -= amount;
        
        if (this.health <= 0) {
            this.health = 0;
            this.die(attackerName);
        }
    }

    die(killerName) {
        this.isDead = true;
        this.deaths++;
        this.killStreak = 0;
        GameAudio.play('death', 0.5);
        
        if (window.game) {
            window.game.onPlayerDeath(killerName);
        }
    }

    addKill() {
        this.kills++;
        this.killStreak++;
        this.score += 100;
        if (this.killStreak > this.bestStreak) this.bestStreak = this.killStreak;
        
        GameAudio.play('kill', 0.4);
        
        // Check for kill streaks
        if (Utils.streakNames[this.killStreak]) {
            GameAudio.play('streak', 0.5);
        }
    }

    getForwardDirection() {
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyEuler(new THREE.Euler(0, this.rotation.y, 0, 'YXZ'));
        return dir;
    }

    getAimDirection() {
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyEuler(new THREE.Euler(this.rotation.x, this.rotation.y, 0, 'YXZ'));
        return dir;
    }
}
