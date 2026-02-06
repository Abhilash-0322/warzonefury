/* ==========================================
   WARZONE FURY - Bot AI System
   Smart bots with pathfinding, combat, and tactics
   ========================================== */

class Bot {
    constructor(scene, gameMap, id) {
        this.scene = scene;
        this.map = gameMap;
        this.id = id;
        this.name = Utils.getRandomBotName();

        // Transform
        this.position = new THREE.Vector3();
        this.velocity = new THREE.Vector3();
        this.targetRotation = 0;
        this.currentRotation = 0;
        this.pitch = 0;

        // Stats
        this.health = 100;
        this.maxHealth = 100;
        this.shield = 50;
        this.maxShield = 50;
        this.isDead = false;
        this.kills = 0;
        this.deaths = 0;
        this.score = 0;

        // Combat
        this.weapon = Utils.randomElement(['m4a1', 'mp5', 'awp', 'spas12', 'm249']);
        this.weaponDef = WEAPON_DEFS[this.weapon];
        this.fireTimer = 0;
        this.burstCount = 0;
        this.maxBurst = Utils.randomInt(3, 8);
        this.burstCooldown = 0;

        // AI State
        this.state = 'patrol';    // patrol, combat, chase, flee, cover, dead
        this.target = null;       // Current target player/bot to fight
        this.targetPoint = null;  // Navigation target
        this.stateTimer = 0;
        this.alertLevel = 0;     // 0-100
        this.lastKnownTargetPos = null;

        // Movement
        this.speed = Utils.random(5, 8);
        this.pathIndex = 0;
        this.stuckTimer = 0;
        this.lastPosition = new THREE.Vector3();

        // Respawn
        this.respawnTime = 5;
        this.respawnTimer = 0;

        // Difficulty
        this.accuracy = Utils.random(0.15, 0.5); // Hit chance per shot
        this.reactionTime = Utils.random(0.3, 0.8);
        this.reactionTimer = 0;
        this.aggressiveness = Utils.random(0.3, 0.9);

        // Visual
        this.mesh = null;
        this.headMesh = null;
        this.bodyMesh = null;
        this.nameTag = null;

        // Hitbox
        this.hitboxRadius = 0.5;
        this.hitboxHeight = 1.8;
        this.headHeight = 1.65; // Y offset for headshot detection
        this.headRadius = 0.25;

        this._createModel();
    }

    _createModel() {
        this.mesh = new THREE.Group();

        // Body (torso)
        const bodyGeo = new THREE.BoxGeometry(0.6, 0.9, 0.35);
        const teamColors = [0xcc4444, 0x44cc44, 0x4444cc, 0xcccc44, 0xcc44cc, 0x44cccc];
        const bodyMat = new THREE.MeshLambertMaterial({ 
            color: Utils.randomElement(teamColors) 
        });
        this.bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        this.bodyMesh.position.y = 0.75;
        this.bodyMesh.castShadow = true;
        this.mesh.add(this.bodyMesh);

        // Head
        const headGeo = new THREE.SphereGeometry(0.2, 8, 8);
        const headMat = new THREE.MeshLambertMaterial({ color: 0xddbb99 });
        this.headMesh = new THREE.Mesh(headGeo, headMat);
        this.headMesh.position.y = 1.5;
        this.headMesh.castShadow = true;
        this.mesh.add(this.headMesh);

        // Helmet
        const helmetGeo = new THREE.SphereGeometry(0.22, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
        const helmetMat = new THREE.MeshLambertMaterial({ color: 0x445544 });
        const helmet = new THREE.Mesh(helmetGeo, helmetMat);
        helmet.position.y = 1.55;
        this.mesh.add(helmet);

        // Arms
        const armGeo = new THREE.BoxGeometry(0.15, 0.6, 0.15);
        const armMat = new THREE.MeshLambertMaterial({ color: 0x445544 });
        
        const leftArm = new THREE.Mesh(armGeo, armMat);
        leftArm.position.set(-0.45, 0.75, 0);
        this.mesh.add(leftArm);

        const rightArm = new THREE.Mesh(armGeo, armMat);
        rightArm.position.set(0.45, 0.75, 0);
        this.mesh.add(rightArm);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
        const legMat = new THREE.MeshLambertMaterial({ color: 0x333333 });

        const leftLeg = new THREE.Mesh(legGeo, legMat);
        leftLeg.position.set(-0.15, 0.15, 0);
        this.mesh.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeo, legMat);
        rightLeg.position.set(0.15, 0.15, 0);
        this.mesh.add(rightLeg);

        // Gun
        const gunGeo = new THREE.BoxGeometry(0.06, 0.06, 0.4);
        const gunMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
        const gun = new THREE.Mesh(gunGeo, gunMat);
        gun.position.set(0.35, 0.85, -0.25);
        this.mesh.add(gun);

        // Health bar above head
        const hpBarBg = new THREE.Mesh(
            new THREE.PlaneGeometry(0.8, 0.06),
            new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide })
        );
        hpBarBg.position.y = 2.0;
        this.mesh.add(hpBarBg);

        this.healthBarMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(0.8, 0.06),
            new THREE.MeshBasicMaterial({ color: 0xff4444, side: THREE.DoubleSide })
        );
        this.healthBarMesh.position.y = 2.0;
        this.healthBarMesh.position.z = 0.001;
        this.mesh.add(this.healthBarMesh);

        this.scene.add(this.mesh);
    }

    spawn(position) {
        this.position.copy(position);
        this.position.y = 0;
        this.health = this.maxHealth;
        this.shield = this.maxShield;
        this.isDead = false;
        this.state = 'patrol';
        this.target = null;
        this.mesh.visible = true;
        this.stateTimer = 0;
        this.alertLevel = 0;
        this.fireTimer = 0;
        this.targetPoint = this.map.getRandomNavPoint();
    }

    update(dt, player, allBots) {
        if (this.isDead) {
            this.respawnTimer -= dt;
            if (this.respawnTimer <= 0) {
                this.spawn(this.map.getRandomSpawnPoint());
            }
            return;
        }

        // Update AI state
        this._updateAI(dt, player, allBots);
        
        // Update movement
        this._updateMovement(dt);
        
        // Update combat
        this._updateCombat(dt, player);
        
        // Update visuals
        this._updateVisuals(dt, player);

        // Stuck detection
        if (Utils.distance3D(this.position, this.lastPosition) < 0.01) {
            this.stuckTimer += dt;
            if (this.stuckTimer > 2) {
                this.targetPoint = this.map.getRandomNavPoint();
                this.stuckTimer = 0;
            }
        } else {
            this.stuckTimer = 0;
        }
        this.lastPosition.copy(this.position);
    }

    _updateAI(dt, player, allBots) {
        this.stateTimer += dt;

        // Detect player
        const distToPlayer = Utils.distance3D(this.position, player.position);
        const canSeePlayer = !player.isDead && distToPlayer < 60 && this._hasLineOfSight(player.position);

        if (canSeePlayer) {
            this.alertLevel = Math.min(100, this.alertLevel + dt * 80);
            this.lastKnownTargetPos = player.position.clone();
        } else {
            this.alertLevel = Math.max(0, this.alertLevel - dt * 20);
        }

        switch (this.state) {
            case 'patrol':
                if (canSeePlayer && this.alertLevel > 30) {
                    this.reactionTimer = this.reactionTime;
                    this.state = 'combat';
                    this.target = player;
                    this.stateTimer = 0;
                }
                // Move to random nav points
                if (!this.targetPoint || this._reachedTarget()) {
                    this.targetPoint = this.map.getRandomNavPoint();
                }
                break;

            case 'combat':
                this.reactionTimer = Math.max(0, this.reactionTimer - dt);
                
                if (player.isDead || distToPlayer > 80) {
                    this.state = 'patrol';
                    this.target = null;
                    this.targetPoint = this.map.getRandomNavPoint();
                    break;
                }

                // Decide whether to chase, strafe, or take cover
                if (this.health < 30 && this.aggressiveness < 0.5) {
                    this.state = 'flee';
                    this.targetPoint = this.map.getNearestCoverPoint(this.position);
                    break;
                }

                if (distToPlayer > 30) {
                    // Chase
                    this.targetPoint = player.position.clone();
                } else if (distToPlayer < 8 && this.aggressiveness < 0.6) {
                    // Back up
                    const away = this.position.clone().sub(player.position).normalize().multiplyScalar(15);
                    this.targetPoint = this.position.clone().add(away);
                } else {
                    // Strafe
                    if (this.stateTimer > Utils.random(1, 3)) {
                        const strafeDir = new THREE.Vector3(
                            Utils.random(-1, 1), 0, Utils.random(-1, 1)
                        ).normalize().multiplyScalar(Utils.random(3, 8));
                        this.targetPoint = this.position.clone().add(strafeDir);
                        this.stateTimer = 0;
                    }
                }
                break;

            case 'flee':
                if (this.health > 50 || this.stateTimer > 5) {
                    this.state = 'combat';
                    this.stateTimer = 0;
                    break;
                }
                if (!this.targetPoint || this._reachedTarget()) {
                    this.targetPoint = this.map.getNearestCoverPoint(this.position);
                    if (!this.targetPoint) {
                        this.targetPoint = this.map.getRandomNavPoint();
                    }
                }
                break;

            case 'chase':
                if (!this.target || distToPlayer > 80) {
                    this.state = 'patrol';
                    this.target = null;
                    break;
                }
                this.targetPoint = this.lastKnownTargetPos || this.map.getRandomNavPoint();
                if (canSeePlayer) {
                    this.state = 'combat';
                    this.stateTimer = 0;
                }
                break;
        }
    }

    _updateMovement(dt) {
        if (!this.targetPoint) return;

        const dx = this.targetPoint.x - this.position.x;
        const dz = this.targetPoint.z - this.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist > 1) {
            // Face movement direction (or target in combat)
            let targetAngle;
            if (this.state === 'combat' && this.target) {
                const tdx = this.target.position.x - this.position.x;
                const tdz = this.target.position.z - this.position.z;
                targetAngle = Math.atan2(tdx, tdz);
            } else {
                targetAngle = Math.atan2(dx, dz);
            }

            // Smooth rotation
            let angleDiff = targetAngle - this.currentRotation;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            this.currentRotation += angleDiff * Math.min(8 * dt, 1);

            // Move
            const moveAngle = Math.atan2(dx, dz);
            const speed = this.state === 'flee' ? this.speed * 1.3 : this.speed;
            
            const vx = Math.sin(moveAngle) * speed;
            const vz = Math.cos(moveAngle) * speed;

            const newPos = this.position.clone();
            newPos.x += vx * dt;
            newPos.z += vz * dt;

            // Collision check
            if (!this.map.checkCollision(newPos, 0.5, 1.8)) {
                this.position.x = newPos.x;
                this.position.z = newPos.z;
            } else {
                // Try to go around
                newPos.copy(this.position);
                newPos.x += vx * dt;
                if (!this.map.checkCollision(newPos, 0.5, 1.8)) {
                    this.position.x = newPos.x;
                } else {
                    newPos.copy(this.position);
                    newPos.z += vz * dt;
                    if (!this.map.checkCollision(newPos, 0.5, 1.8)) {
                        this.position.z = newPos.z;
                    } else {
                        this.targetPoint = this.map.getRandomNavPoint();
                    }
                }
            }

            // Map boundaries
            const half = this.map.mapSize / 2 - 2;
            this.position.x = Utils.clamp(this.position.x, -half, half);
            this.position.z = Utils.clamp(this.position.z, -half, half);
        }
    }

    _updateCombat(dt, player) {
        if (this.state !== 'combat' || !this.target || this.reactionTimer > 0) return;

        this.fireTimer -= dt;

        // Aim at player (with some inaccuracy)
        const dx = player.position.x - this.position.x;
        const dy = player.position.y - this.position.y - 0.5;
        const dz = player.position.z - this.position.z;
        const distH = Math.sqrt(dx * dx + dz * dz);
        this.pitch = -Math.atan2(dy, distH);

        // Fire
        if (this.fireTimer <= 0 && this._hasLineOfSight(player.position)) {
            this.fireTimer = this.weaponDef.fireRate;
            this.burstCount++;

            // Check if hit (probability based)
            const distToPlayer = Utils.distance3D(this.position, player.position);
            const distFactor = 1 - Math.min(distToPlayer / this.weaponDef.range, 1);
            const hitChance = this.accuracy * distFactor;

            // Sound
            GameAudio.play3D(this.weaponDef.sound, player.position, player.rotation.y, this.position, 0.3);

            // Muzzle flash
            const muzzlePos = this.position.clone();
            muzzlePos.y += 0.85;
            const fireDir = new THREE.Vector3(dx, dy, dz).normalize();
            muzzlePos.add(fireDir.clone().multiplyScalar(0.5));

            if (window.game && window.game.particles) {
                window.game.particles.createMuzzleFlash(muzzlePos, fireDir);
            }

            if (Math.random() < hitChance) {
                const isHeadshot = Math.random() < 0.15;
                const damage = this.weaponDef.damage * (isHeadshot ? this.weaponDef.headshotMult : 1) * 0.6; // Reduced bot damage
                player.takeDamage(damage, this.name);

                // Hit effect at player
                if (window.game && window.game.particles) {
                    const hitPos = player.position.clone();
                    hitPos.y -= 0.5;
                    window.game.particles.createBloodEffect(hitPos);
                }

                // Damage indicator on HUD
                if (window.game) {
                    window.game.ui.showDamageIndicator(this.position, player);
                }
            } else {
                // Miss - bullet impact near player
                const missDir = fireDir.clone();
                missDir.x += Utils.random(-0.1, 0.1);
                missDir.y += Utils.random(-0.1, 0.1);
                missDir.z += Utils.random(-0.1, 0.1);
                const mapHit = this.map.raycast(muzzlePos, missDir, this.weaponDef.range);
                if (mapHit && window.game && window.game.particles) {
                    window.game.particles.createBulletImpact(mapHit.point, mapHit.normal);
                }
            }

            // Burst control
            if (this.burstCount >= this.maxBurst) {
                this.burstCount = 0;
                this.fireTimer = Utils.random(0.3, 1.0);
                this.maxBurst = Utils.randomInt(3, 8);
            }
        }
    }

    _hasLineOfSight(targetPos) {
        const origin = this.position.clone();
        origin.y += 1.2; // eye height
        
        const dir = targetPos.clone().sub(origin).normalize();
        const dist = Utils.distance3D(origin, targetPos);
        
        const hit = this.map.raycast(origin, dir, dist);
        
        // If hit is beyond target, we have LOS
        return !hit || hit.distance > dist - 1;
    }

    _reachedTarget() {
        if (!this.targetPoint) return true;
        return Utils.distance2D(this.position.x, this.position.z, 
                               this.targetPoint.x, this.targetPoint.z) < 2;
    }

    _updateVisuals(dt, player) {
        if (!this.mesh) return;

        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.currentRotation;

        // Leg animation (simple walk cycle)
        const isMoving = this.velocity && (Math.abs(this.position.x - this.lastPosition.x) > 0.001 || 
                         Math.abs(this.position.z - this.lastPosition.z) > 0.001);
        const time = performance.now() * 0.005;
        
        // Apply forward bob
        if (this.mesh.children.length > 5) {
            // Legs
            this.mesh.children[4].position.y = 0.15 + Math.sin(time * 2) * 0.05;
            this.mesh.children[5].position.y = 0.15 + Math.sin(time * 2 + Math.PI) * 0.05;
        }

        // Health bar
        if (this.healthBarMesh) {
            const hpFrac = this.health / this.maxHealth;
            this.healthBarMesh.scale.x = hpFrac;
            this.healthBarMesh.position.x = -(1 - hpFrac) * 0.4;
            
            // Face camera
            this.healthBarMesh.parent.children.forEach(child => {
                if (child === this.healthBarMesh || child === this.healthBarMesh.parent.children[this.healthBarMesh.parent.children.length - 2]) {
                    // Make health bar face camera
                }
            });
        }

        // Look at camera for health bar
        const toCamera = player.position.clone().sub(this.position);
        const hpBarY = Math.atan2(toCamera.x, toCamera.z);
        // Rotate just the health bar to face player (simplified)
    }

    takeDamage(amount, headshot = false) {
        if (this.isDead) return;

        // Shield first
        if (this.shield > 0) {
            const shieldDmg = Math.min(this.shield, amount);
            this.shield -= shieldDmg;
            amount -= shieldDmg;
        }

        this.health -= amount;
        
        // Become alert
        this.alertLevel = 100;
        if (this.state === 'patrol') {
            this.state = 'combat';
        }

        if (this.health <= 0) {
            this.health = 0;
            this.die();
            return true; // killed
        }
        return false;
    }

    die() {
        this.isDead = true;
        this.deaths++;
        this.mesh.visible = false;
        this.respawnTimer = this.respawnTime;
        this.state = 'dead';
    }

    getAABB() {
        return {
            minX: this.position.x - this.hitboxRadius,
            maxX: this.position.x + this.hitboxRadius,
            minY: this.position.y,
            maxY: this.position.y + this.hitboxHeight,
            minZ: this.position.z - this.hitboxRadius,
            maxZ: this.position.z + this.hitboxRadius
        };
    }

    getHeadAABB() {
        return {
            minX: this.position.x - this.headRadius,
            maxX: this.position.x + this.headRadius,
            minY: this.position.y + this.headHeight - this.headRadius,
            maxY: this.position.y + this.headHeight + this.headRadius,
            minZ: this.position.z - this.headRadius,
            maxZ: this.position.z + this.headRadius
        };
    }

    dispose() {
        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh.traverse(child => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
            });
        }
    }
}

class BotManager {
    constructor(scene, gameMap, botCount = 8) {
        this.scene = scene;
        this.map = gameMap;
        this.bots = [];
        this.botCount = botCount;
    }

    init() {
        for (let i = 0; i < this.botCount; i++) {
            const bot = new Bot(this.scene, this.map, i);
            bot.spawn(this.map.getRandomSpawnPoint());
            this.bots.push(bot);
        }
    }

    update(dt, player) {
        for (const bot of this.bots) {
            bot.update(dt, player, this.bots);
        }
    }

    // Check if a ray hits any bot - returns { bot, point, headshot, distance }
    raycastBots(origin, direction, maxDist) {
        let closest = null;
        let closestDist = maxDist;

        for (const bot of this.bots) {
            if (bot.isDead) continue;

            // Check headshot first
            const headDist = Utils.raycastAABB(origin, direction, bot.getHeadAABB());
            if (headDist !== null && headDist < closestDist) {
                closestDist = headDist;
                const point = origin.clone().add(direction.clone().multiplyScalar(headDist));
                closest = { bot, point, headshot: true, distance: headDist };
            }

            // Body hit
            const bodyDist = Utils.raycastAABB(origin, direction, bot.getAABB());
            if (bodyDist !== null && bodyDist < closestDist) {
                closestDist = bodyDist;
                const point = origin.clone().add(direction.clone().multiplyScalar(bodyDist));
                closest = { bot, point, headshot: false, distance: bodyDist };
            }
        }

        return closest;
    }

    // Get bots within radius (for explosions)
    getBotsInRadius(center, radius) {
        const result = [];
        for (const bot of this.bots) {
            if (bot.isDead) continue;
            const dist = Utils.distance3D(center, bot.position);
            if (dist < radius) {
                result.push({ bot, distance: dist });
            }
        }
        return result;
    }

    dispose() {
        for (const bot of this.bots) {
            bot.dispose();
        }
        this.bots = [];
    }
}
