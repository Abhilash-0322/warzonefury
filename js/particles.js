/* ==========================================
   WARZONE FURY - Particle Effects System
   ========================================== */

class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.muzzleFlashes = [];
        this.bulletTrails = [];
        this.explosions = [];
        this.bloodEffects = [];
        this.buildEffects = [];
        this.emoteEffects = [];
        
        // Object pools for performance
        this.particleMaterials = {};
        this._initMaterials();
    }

    _initMaterials() {
        this.particleMaterials.spark = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
        this.particleMaterials.blood = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        this.particleMaterials.smoke = new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.5 });
        this.particleMaterials.debris = new THREE.MeshBasicMaterial({ color: 0x666644 });
        this.particleMaterials.fire = new THREE.MeshBasicMaterial({ color: 0xff4400 });
        this.particleMaterials.blue = new THREE.MeshBasicMaterial({ color: 0x4488ff, transparent: true, opacity: 0.6 });
        this.particleMaterials.white = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.particleMaterials.green = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        this.particleMaterials.emote = new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.7 });
    }

    // Muzzle flash effect
    createMuzzleFlash(position, direction) {
        const flashGeo = new THREE.SphereGeometry(0.15, 4, 4);
        const flashMat = new THREE.MeshBasicMaterial({ 
            color: 0xffdd00, 
            transparent: true,
            opacity: 1
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(position);
        flash.position.add(direction.clone().multiplyScalar(0.5));
        this.scene.add(flash);

        // Light flash
        const light = new THREE.PointLight(0xffaa00, 3, 8);
        light.position.copy(flash.position);
        this.scene.add(light);

        this.muzzleFlashes.push({
            mesh: flash,
            light: light,
            life: 0.05,
            maxLife: 0.05
        });

        // Sparks
        for (let i = 0; i < 5; i++) {
            this._createSparkParticle(position, direction);
        }
    }

    _createSparkParticle(pos, dir) {
        const geo = new THREE.BoxGeometry(0.02, 0.02, 0.08);
        const mesh = new THREE.Mesh(geo, this.particleMaterials.spark);
        mesh.position.copy(pos);
        
        const vel = dir.clone().multiplyScalar(Utils.random(5, 15));
        vel.x += Utils.random(-3, 3);
        vel.y += Utils.random(-1, 3);
        vel.z += Utils.random(-3, 3);

        this.scene.add(mesh);
        this.particles.push({
            mesh,
            velocity: vel,
            life: Utils.random(0.1, 0.3),
            maxLife: 0.3,
            gravity: true,
            fadeOut: true
        });
    }

    // Bullet impact effect
    createBulletImpact(position, normal) {
        // Impact sparks
        for (let i = 0; i < 8; i++) {
            const geo = new THREE.BoxGeometry(0.03, 0.03, 0.03);
            const mat = Math.random() > 0.5 ? this.particleMaterials.spark : this.particleMaterials.debris;
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);

            const vel = new THREE.Vector3(
                normal.x * Utils.random(1, 5) + Utils.random(-3, 3),
                normal.y * Utils.random(1, 5) + Utils.random(1, 5),
                normal.z * Utils.random(1, 5) + Utils.random(-3, 3)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(0.2, 0.6),
                maxLife: 0.6,
                gravity: true,
                fadeOut: true
            });
        }

        // Smoke puff
        for (let i = 0; i < 3; i++) {
            const geo = new THREE.SphereGeometry(Utils.random(0.05, 0.15), 4, 4);
            const mat = new THREE.MeshBasicMaterial({ 
                color: 0x999999, 
                transparent: true, 
                opacity: 0.4 
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);

            const vel = new THREE.Vector3(
                Utils.random(-0.5, 0.5),
                Utils.random(0.5, 2),
                Utils.random(-0.5, 0.5)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(0.3, 0.8),
                maxLife: 0.8,
                gravity: false,
                fadeOut: true,
                grow: true
            });
        }

        // Impact decal (a dark circle on surface)
        const decalGeo = new THREE.PlaneGeometry(0.3, 0.3);
        const decalMat = new THREE.MeshBasicMaterial({
            color: 0x222222,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        const decal = new THREE.Mesh(decalGeo, decalMat);
        decal.position.copy(position);
        decal.position.add(normal.clone().multiplyScalar(0.01));
        decal.lookAt(position.clone().add(normal));
        this.scene.add(decal);

        // Decal fades after few seconds
        this.particles.push({
            mesh: decal,
            velocity: new THREE.Vector3(0, 0, 0),
            life: 8,
            maxLife: 8,
            gravity: false,
            fadeOut: true,
            fadeStart: 5
        });
    }

    // Blood effect when hitting a player
    createBloodEffect(position) {
        for (let i = 0; i < 12; i++) {
            const geo = new THREE.SphereGeometry(Utils.random(0.02, 0.06), 3, 3);
            const mat = new THREE.MeshBasicMaterial({
                color: new THREE.Color(Utils.random(0.5, 0.8), 0, 0),
                transparent: true,
                opacity: 0.8
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);

            const vel = new THREE.Vector3(
                Utils.random(-4, 4),
                Utils.random(-1, 5),
                Utils.random(-4, 4)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(0.3, 0.8),
                maxLife: 0.8,
                gravity: true,
                fadeOut: true
            });
        }
    }

    // Bullet trail (tracer)
    createBulletTrail(start, end) {
        const direction = end.clone().sub(start);
        const length = direction.length();
        direction.normalize();

        const geo = new THREE.CylinderGeometry(0.01, 0.01, length, 3);
        geo.rotateX(Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: 0xffdd88,
            transparent: true,
            opacity: 0.6
        });
        const trail = new THREE.Mesh(geo, mat);

        const mid = start.clone().add(end).multiplyScalar(0.5);
        trail.position.copy(mid);
        trail.lookAt(end);

        this.scene.add(trail);
        this.bulletTrails.push({
            mesh: trail,
            life: 0.1,
            maxLife: 0.1
        });
    }

    // Explosion effect
    createExplosion(position, radius = 5) {
        // Flash
        const flashGeo = new THREE.SphereGeometry(radius * 0.8, 8, 8);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0xff8800,
            transparent: true,
            opacity: 0.8
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(position);
        this.scene.add(flash);

        const light = new THREE.PointLight(0xff6600, 10, radius * 3);
        light.position.copy(position);
        this.scene.add(light);

        this.explosions.push({
            mesh: flash,
            light: light,
            life: 0.6,
            maxLife: 0.6,
            radius: radius
        });

        // Debris particles
        for (let i = 0; i < 30; i++) {
            const geo = new THREE.BoxGeometry(
                Utils.random(0.05, 0.2),
                Utils.random(0.05, 0.2),
                Utils.random(0.05, 0.2)
            );
            const matType = Math.random();
            let mat;
            if (matType < 0.3) mat = this.particleMaterials.fire;
            else if (matType < 0.6) mat = this.particleMaterials.spark;
            else mat = this.particleMaterials.debris;

            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);

            const vel = new THREE.Vector3(
                Utils.random(-8, 8),
                Utils.random(2, 12),
                Utils.random(-8, 8)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(0.5, 2),
                maxLife: 2,
                gravity: true,
                fadeOut: true,
                spin: true
            });
        }

        // Smoke cloud
        for (let i = 0; i < 10; i++) {
            const size = Utils.random(0.3, 1.0);
            const geo = new THREE.SphereGeometry(size, 4, 4);
            const mat = new THREE.MeshBasicMaterial({
                color: new THREE.Color(0.3, 0.3, 0.3),
                transparent: true,
                opacity: 0.5
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.add(new THREE.Vector3(
                Utils.random(-1, 1),
                Utils.random(0, 2),
                Utils.random(-1, 1)
            ));

            const vel = new THREE.Vector3(
                Utils.random(-2, 2),
                Utils.random(1, 4),
                Utils.random(-2, 2)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(1, 3),
                maxLife: 3,
                gravity: false,
                fadeOut: true,
                grow: true
            });
        }
    }

    // Build effect (Fortnite-style)
    createBuildEffect(position) {
        for (let i = 0; i < 15; i++) {
            const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
            const mesh = new THREE.Mesh(geo, this.particleMaterials.blue);
            mesh.position.copy(position);
            mesh.position.add(new THREE.Vector3(
                Utils.random(-2, 2),
                Utils.random(-2, 2),
                Utils.random(-2, 2)
            ));

            const target = position.clone();
            this.scene.add(mesh);
            this.buildEffects.push({
                mesh,
                target,
                life: 0.5,
                maxLife: 0.5
            });
        }
    }

    // Emote particle burst
    createEmoteEffect(position, color = 0xff6b00) {
        for (let i = 0; i < 20; i++) {
            const geo = new THREE.SphereGeometry(0.05, 3, 3);
            const mat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.8
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 2;

            const angle = (i / 20) * Math.PI * 2;
            const vel = new THREE.Vector3(
                Math.cos(angle) * Utils.random(2, 4),
                Utils.random(2, 5),
                Math.sin(angle) * Utils.random(2, 4)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(0.5, 1.5),
                maxLife: 1.5,
                gravity: true,
                fadeOut: true
            });
        }
    }

    // Elimination effect (big dramatic one)
    createEliminationEffect(position) {
        // Golden burst
        for (let i = 0; i < 25; i++) {
            const geo = new THREE.BoxGeometry(
                Utils.random(0.03, 0.1),
                Utils.random(0.03, 0.1),
                Utils.random(0.03, 0.1)
            );
            const mat = new THREE.MeshBasicMaterial({
                color: new THREE.Color(1, Utils.random(0.5, 1), 0),
                transparent: true,
                opacity: 1
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 1;

            const vel = new THREE.Vector3(
                Utils.random(-6, 6),
                Utils.random(2, 8),
                Utils.random(-6, 6)
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                velocity: vel,
                life: Utils.random(0.5, 1.5),
                maxLife: 1.5,
                gravity: true,
                fadeOut: true,
                spin: true
            });
        }

        // Light flash
        const light = new THREE.PointLight(0xffaa00, 5, 15);
        light.position.copy(position);
        light.position.y += 1;
        this.scene.add(light);
        
        this.muzzleFlashes.push({
            mesh: null,
            light: light,
            life: 0.3,
            maxLife: 0.3
        });
    }

    // Update all particles
    update(dt) {
        // Update generic particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                if (p.mesh.geometry) p.mesh.geometry.dispose();
                if (p.mesh.material && !this._isSharedMaterial(p.mesh.material)) {
                    p.mesh.material.dispose();
                }
                this.particles.splice(i, 1);
                continue;
            }

            // Apply velocity
            p.mesh.position.x += p.velocity.x * dt;
            p.mesh.position.y += p.velocity.y * dt;
            p.mesh.position.z += p.velocity.z * dt;

            // Apply gravity
            if (p.gravity) {
                p.velocity.y -= 15 * dt;
            }

            // Ground collision
            if (p.mesh.position.y < 0.02) {
                p.mesh.position.y = 0.02;
                p.velocity.y *= -0.3;
                p.velocity.x *= 0.8;
                p.velocity.z *= 0.8;
            }

            // Fade out
            if (p.fadeOut && p.mesh.material.transparent) {
                const fadeStart = p.fadeStart || 0;
                if (p.life < p.maxLife - fadeStart) {
                    p.mesh.material.opacity = p.life / (p.maxLife - fadeStart);
                }
            }

            // Grow
            if (p.grow) {
                const scale = 1 + (1 - p.life / p.maxLife) * 2;
                p.mesh.scale.setScalar(scale);
            }

            // Spin
            if (p.spin) {
                p.mesh.rotation.x += dt * 10;
                p.mesh.rotation.z += dt * 8;
            }
        }

        // Update muzzle flashes
        for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
            const f = this.muzzleFlashes[i];
            f.life -= dt;
            if (f.life <= 0) {
                if (f.mesh) {
                    this.scene.remove(f.mesh);
                    f.mesh.geometry.dispose();
                    f.mesh.material.dispose();
                }
                if (f.light) {
                    this.scene.remove(f.light);
                }
                this.muzzleFlashes.splice(i, 1);
            } else {
                if (f.light) {
                    f.light.intensity = (f.life / f.maxLife) * 3;
                }
            }
        }

        // Update bullet trails
        for (let i = this.bulletTrails.length - 1; i >= 0; i--) {
            const t = this.bulletTrails[i];
            t.life -= dt;
            if (t.life <= 0) {
                this.scene.remove(t.mesh);
                t.mesh.geometry.dispose();
                t.mesh.material.dispose();
                this.bulletTrails.splice(i, 1);
            } else {
                t.mesh.material.opacity = t.life / t.maxLife;
            }
        }

        // Update explosions
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const e = this.explosions[i];
            e.life -= dt;
            if (e.life <= 0) {
                this.scene.remove(e.mesh);
                this.scene.remove(e.light);
                e.mesh.geometry.dispose();
                e.mesh.material.dispose();
                this.explosions.splice(i, 1);
            } else {
                const t = 1 - (e.life / e.maxLife);
                e.mesh.scale.setScalar(1 + t * 2);
                e.mesh.material.opacity = (1 - t) * 0.8;
                e.light.intensity = (1 - t * t) * 10;
            }
        }

        // Update build effects
        for (let i = this.buildEffects.length - 1; i >= 0; i--) {
            const b = this.buildEffects[i];
            b.life -= dt;
            if (b.life <= 0) {
                this.scene.remove(b.mesh);
                b.mesh.geometry.dispose();
                this.buildEffects.splice(i, 1);
            } else {
                const t = 1 - (b.life / b.maxLife);
                b.mesh.position.lerp(b.target, t);
                b.mesh.material.opacity = 1 - t;
            }
        }
    }

    _isSharedMaterial(mat) {
        return Object.values(this.particleMaterials).includes(mat);
    }

    // Cleanup
    dispose() {
        for (const p of this.particles) {
            this.scene.remove(p.mesh);
        }
        for (const f of this.muzzleFlashes) {
            if (f.mesh) this.scene.remove(f.mesh);
            if (f.light) this.scene.remove(f.light);
        }
        for (const t of this.bulletTrails) {
            this.scene.remove(t.mesh);
        }
        for (const e of this.explosions) {
            this.scene.remove(e.mesh);
            this.scene.remove(e.light);
        }
        this.particles = [];
        this.muzzleFlashes = [];
        this.bulletTrails = [];
        this.explosions = [];
        this.buildEffects = [];
    }
}
