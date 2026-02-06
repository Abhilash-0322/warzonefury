/* ==========================================
   WARZONE FURY - Animation System
   Handles emotes, killcam, and special animations
   ========================================== */

class AnimationSystem {
    constructor(scene) {
        this.scene = scene;
        this.activeAnimations = [];
        this.emotes = {
            dance1: { name: 'Dance', duration: 3, color: 0xff6b00 },
            wave: { name: 'Wave', duration: 2, color: 0x00ff00 },
            laugh: { name: 'Laugh', duration: 2, color: 0xffff00 },
            salute: { name: 'Salute', duration: 1.5, color: 0x0088ff },
            flex: { name: 'Flex', duration: 2.5, color: 0xff0000 },
            clap: { name: 'Clap', duration: 2, color: 0xff88ff },
            dance2: { name: 'Boogie', duration: 3.5, color: 0x00ffff },
            taunt: { name: 'Taunt', duration: 2, color: 0xff4400 },
        };
    }

    // Play emote animation at position
    playEmote(emoteName, position) {
        const emote = this.emotes[emoteName];
        if (!emote) return;

        // Create particle ring effect
        const particles = [];
        const ringCount = 20;
        
        for (let i = 0; i < ringCount; i++) {
            const angle = (i / ringCount) * Math.PI * 2;
            const geo = new THREE.SphereGeometry(0.06, 4, 4);
            const mat = new THREE.MeshBasicMaterial({
                color: emote.color,
                transparent: true,
                opacity: 0.8
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 2;
            this.scene.add(mesh);
            
            particles.push({
                mesh,
                angle,
                radius: 0,
                height: 0,
                speed: Utils.random(1, 3)
            });
        }

        // Create floating text
        const textSprite = this._createTextSprite(emote.name, emote.color);
        textSprite.position.copy(position);
        textSprite.position.y += 2.5;
        this.scene.add(textSprite);

        this.activeAnimations.push({
            type: 'emote',
            particles,
            textSprite,
            position: position.clone(),
            life: emote.duration,
            maxLife: emote.duration,
            emote: emote
        });
    }

    // Kill celebration effect
    playKillEffect(position) {
        const particles = [];
        
        // Star burst
        for (let i = 0; i < 15; i++) {
            const angle = (i / 15) * Math.PI * 2;
            const geo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
            const mat = new THREE.MeshBasicMaterial({
                color: new THREE.Color(1, Utils.random(0.3, 1), 0),
                transparent: true,
                opacity: 1
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 1.5;
            this.scene.add(mesh);

            particles.push({
                mesh,
                velocity: new THREE.Vector3(
                    Math.cos(angle) * Utils.random(3, 6),
                    Utils.random(3, 7),
                    Math.sin(angle) * Utils.random(3, 6)
                ),
                gravity: true
            });
        }

        this.activeAnimations.push({
            type: 'killEffect',
            particles,
            life: 1.5,
            maxLife: 1.5
        });
    }

    // Headshot confirmation animation
    playHeadshotEffect() {
        // Screen flash effect - handled in CSS
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(255, 0, 0, 0.15); z-index: 55;
            pointer-events: none; animation: fadeIn 0.05s ease-out forwards;
        `;
        document.body.appendChild(overlay);
        setTimeout(() => overlay.remove(), 150);
    }

    // Victory/defeat screen animation
    playEndGameEffect(won) {
        // Create falling confetti if won
        if (won) {
            for (let i = 0; i < 50; i++) {
                setTimeout(() => {
                    const geo = new THREE.PlaneGeometry(
                        Utils.random(0.1, 0.3),
                        Utils.random(0.1, 0.3)
                    );
                    const mat = new THREE.MeshBasicMaterial({
                        color: new THREE.Color(Math.random(), Math.random(), Math.random()),
                        transparent: true,
                        opacity: 0.8,
                        side: THREE.DoubleSide
                    });
                    const mesh = new THREE.Mesh(geo, mat);
                    mesh.position.set(
                        Utils.random(-5, 5),
                        Utils.random(8, 15),
                        Utils.random(-5, 5)
                    );
                    this.scene.add(mesh);

                    this.activeAnimations.push({
                        type: 'confetti',
                        particles: [{
                            mesh,
                            velocity: new THREE.Vector3(
                                Utils.random(-1, 1),
                                Utils.random(-2, -4),
                                Utils.random(-1, 1)
                            ),
                            spin: true
                        }],
                        life: 5,
                        maxLife: 5
                    });
                }, i * 50);
            }
        }
    }

    // Damage number popup
    showDamageNumber(position, damage, headshot) {
        const color = headshot ? 0xff0000 : 0xffffff;
        const text = headshot ? `${Math.round(damage)} HS` : Math.round(damage).toString();
        
        const sprite = this._createTextSprite(text, color, headshot ? 28 : 22);
        sprite.position.copy(position);
        sprite.position.y += 2;
        sprite.position.x += Utils.random(-0.3, 0.3);
        this.scene.add(sprite);

        this.activeAnimations.push({
            type: 'damageNumber',
            particles: [{ mesh: sprite }],
            velocity: new THREE.Vector3(Utils.random(-0.5, 0.5), 2, Utils.random(-0.5, 0.5)),
            life: 1.0,
            maxLife: 1.0,
            sprite
        });
    }

    _createTextSprite(text, color, size = 24) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        
        ctx.font = `bold ${size}px Orbitron, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Outline
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeText(text, 128, 32);
        
        // Fill
        const hexColor = typeof color === 'number' ? '#' + color.toString(16).padStart(6, '0') : color;
        ctx.fillStyle = hexColor;
        ctx.fillText(text, 128, 32);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;

        const spriteMat = new THREE.SpriteMaterial({ 
            map: texture, 
            transparent: true,
            depthTest: false
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(1, 0.25, 1);
        
        return sprite;
    }

    update(dt) {
        for (let i = this.activeAnimations.length - 1; i >= 0; i--) {
            const anim = this.activeAnimations[i];
            anim.life -= dt;

            if (anim.life <= 0) {
                // Clean up
                for (const p of anim.particles) {
                    this.scene.remove(p.mesh);
                    if (p.mesh.geometry) p.mesh.geometry.dispose();
                    if (p.mesh.material) {
                        if (p.mesh.material.map) p.mesh.material.map.dispose();
                        p.mesh.material.dispose();
                    }
                }
                if (anim.textSprite) {
                    this.scene.remove(anim.textSprite);
                    if (anim.textSprite.material.map) anim.textSprite.material.map.dispose();
                    anim.textSprite.material.dispose();
                }
                this.activeAnimations.splice(i, 1);
                continue;
            }

            const t = 1 - (anim.life / anim.maxLife);

            switch (anim.type) {
                case 'emote':
                    this._updateEmoteAnim(anim, dt, t);
                    break;
                case 'killEffect':
                case 'confetti':
                    this._updateParticleAnim(anim, dt, t);
                    break;
                case 'damageNumber':
                    this._updateDamageNumber(anim, dt, t);
                    break;
            }
        }
    }

    _updateEmoteAnim(anim, dt, t) {
        for (const p of anim.particles) {
            p.radius = Utils.lerp(p.radius, 1.5, 3 * dt);
            p.angle += p.speed * dt;
            p.height = Math.sin(t * Math.PI) * 2;

            p.mesh.position.x = anim.position.x + Math.cos(p.angle) * p.radius;
            p.mesh.position.z = anim.position.z + Math.sin(p.angle) * p.radius;
            p.mesh.position.y = anim.position.y + 1.5 + p.height;

            p.mesh.material.opacity = Math.min(1, anim.life);
        }

        if (anim.textSprite) {
            anim.textSprite.position.y = anim.position.y + 2.5 + Math.sin(t * Math.PI) * 0.5;
            anim.textSprite.material.opacity = Math.min(1, anim.life * 2);
        }
    }

    _updateParticleAnim(anim, dt, t) {
        for (const p of anim.particles) {
            if (p.velocity) {
                p.mesh.position.x += p.velocity.x * dt;
                p.mesh.position.y += p.velocity.y * dt;
                p.mesh.position.z += p.velocity.z * dt;

                if (p.gravity) {
                    p.velocity.y -= 10 * dt;
                }
            }
            if (p.spin) {
                p.mesh.rotation.x += dt * 3;
                p.mesh.rotation.z += dt * 2;
            }
            if (p.mesh.material.transparent) {
                p.mesh.material.opacity = anim.life / anim.maxLife;
            }
        }
    }

    _updateDamageNumber(anim, dt, t) {
        if (anim.sprite) {
            anim.sprite.position.y += 1.5 * dt;
            anim.sprite.material.opacity = anim.life / anim.maxLife;
            const scale = 1 + t * 0.5;
            anim.sprite.scale.set(scale, scale * 0.25, scale);
        }
    }

    dispose() {
        for (const anim of this.activeAnimations) {
            for (const p of anim.particles) {
                this.scene.remove(p.mesh);
            }
            if (anim.textSprite) this.scene.remove(anim.textSprite);
        }
        this.activeAnimations = [];
    }
}
