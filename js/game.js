/* ==========================================
   WARZONE FURY - Main Game Engine
   Ties everything together
   ========================================== */

class Game {
    constructor() {
        // Settings
        this.settings = {
            sensitivity: 5,
            volume: 0.7,
            fov: 90,
            graphics: 'medium',
            crosshairColor: '#00ff00'
        };

        // Game state
        this.state = 'menu'; // menu, loading, playing, paused, gameover
        this.selectedLoadout = 'assault';
        this.matchDuration = 600; // 10 minutes
        this.matchTimer = this.matchDuration;
        this.respawnDelay = 5;
        this.respawnTimer = 0;
        this.isRespawning = false;
        this.isPaused = false;

        // Three.js
        this.renderer = null;
        this.scene = null;
        this.camera = null;

        // Systems
        this.ui = new UIManager();
        this.map = null;
        this.player = null;
        this.botManager = null;
        this.particles = null;
        this.animations = null;

        // Clock
        this.clock = new THREE.Clock();
        this.lastTime = 0;
        this.frameCount = 0;
        this.fps = 0;

        // Input tracking for emote/scoreboard
        this._tabDown = false;
        this._tDown = false;

        this._init();
    }

    _init() {
        // Create renderer
        const canvas = document.getElementById('game-canvas');
        this.renderer = new THREE.WebGLRenderer({ 
            canvas: canvas,
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;

        // Handle resize
        window.addEventListener('resize', () => {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            if (this.camera) {
                this.camera.aspect = window.innerWidth / window.innerHeight;
                this.camera.updateProjectionMatrix();
            }
        });

        // Pointer lock
        canvas.addEventListener('click', () => {
            if (this.state === 'playing') {
                canvas.requestPointerLock();
                GameAudio.init();
                GameAudio.resume();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            if (!document.pointerLockElement && this.state === 'playing' && !this.isPaused) {
                this.pauseGame();
            }
        });

        // Global key handlers (emote wheel, scoreboard, escape)
        document.addEventListener('keydown', (e) => {
            if (this.state !== 'playing') return;

            if (e.code === 'Tab') {
                e.preventDefault();
                if (!this._tabDown && !this.isPaused) {
                    this._tabDown = true;
                    this.ui.showScoreboard(this.player, this.botManager.bots);
                }
            }
            if (e.code === 'KeyT') {
                if (!this._tDown && !this.isPaused) {
                    this._tDown = true;
                    this.ui.showEmoteWheel();
                }
            }
            if (e.code === 'Escape') {
                e.preventDefault();
                if (this.isPaused) {
                    this.resumeGame();
                } else {
                    this.pauseGame();
                }
            }
        });

        document.addEventListener('keyup', (e) => {
            if (e.code === 'Tab') {
                this._tabDown = false;
                this.ui.hideScoreboard();
            }
            if (e.code === 'KeyT') {
                this._tDown = false;
                this.ui.hideEmoteWheel();
            }
        });

        // Emote wheel clicks
        document.querySelectorAll('.emote-option').forEach(opt => {
            opt.addEventListener('click', () => {
                const emoteId = opt.dataset.emote;
                if (this.player && this.animations) {
                    this.animations.playEmote(emoteId, this.player.position);
                    this.ui.hideEmoteWheel();
                }
            });
        });

        // Context menu prevention
        document.addEventListener('contextmenu', (e) => e.preventDefault());

        // Set cursor for menu
        document.body.style.cursor = 'default';

        // Start render loop (for menu bg too)
        this._animate();
    }

    startGame() {
        // Show loading screen
        this.ui.hideAllScreens();
        this.ui.showLoadingScreen();
        document.body.style.cursor = 'none';

        // Simulate loading with progressive progress
        let progress = 0;
        const loadSteps = [
            { p: 0.1, text: 'Initializing engine...' },
            { p: 0.2, text: 'Creating map...' },
            { p: 0.4, text: 'Loading weapons...' },
            { p: 0.6, text: 'Spawning players...' },
            { p: 0.8, text: 'Generating audio...' },
            { p: 0.95, text: 'Almost ready...' },
            { p: 1.0, text: 'Deploying!' },
        ];

        let step = 0;
        const loadInterval = setInterval(() => {
            if (step < loadSteps.length) {
                this.ui.updateLoading(loadSteps[step].p, loadSteps[step].text);
                step++;
            } else {
                clearInterval(loadInterval);
                this._initGame();
            }
        }, 200);
    }

    _initGame() {
        // Clean up previous game if any
        if (this.scene) {
            this._cleanup();
        }

        // Create scene
        this.scene = new THREE.Scene();
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            this.settings.fov,
            window.innerWidth / window.innerHeight,
            0.1,
            500
        );

        // Initialize audio
        GameAudio.init();
        GameAudio.setVolume(this.settings.volume);

        // Create map
        this.map = new GameMap(this.scene);
        this.map.generate();

        // Create particle system
        this.particles = new ParticleSystem(this.scene);

        // Create animation system
        this.animations = new AnimationSystem(this.scene);

        // Create player
        this.player = new Player(this.camera, this.scene, this.map);
        this.player.sensitivity = this.settings.sensitivity * 0.001;
        this.player.init(this.selectedLoadout);
        
        const spawnPoint = this.map.getRandomSpawnPoint();
        this.player.spawn(spawnPoint);

        // Create bots
        this.botManager = new BotManager(this.scene, this.map, 8);
        this.botManager.init();

        // Reset match
        this.matchTimer = this.matchDuration;
        this.isRespawning = false;
        this.state = 'playing';

        // Hide loading, show HUD
        this.ui.hideLoadingScreen();
        this.ui.hideAllScreens();
        this.ui.showHUD();

        // Request pointer lock
        document.getElementById('game-canvas').requestPointerLock();

        this.clock.start();
    }

    _cleanup() {
        if (this.botManager) this.botManager.dispose();
        if (this.particles) this.particles.dispose();
        if (this.animations) this.animations.dispose();
        if (this.scene) {
            while (this.scene.children.length > 0) {
                const child = this.scene.children[0];
                this.scene.remove(child);
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            }
        }
    }

    _animate() {
        requestAnimationFrame(() => this._animate());
        
        const dt = Math.min(this.clock.getDelta(), 0.05); // Cap dt

        if (this.state === 'playing' && !this.isPaused) {
            this._update(dt);
        }

        if (this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }

        // FPS counter
        this.frameCount++;
        const now = performance.now();
        if (now - this.lastTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastTime = now;
        }
    }

    _update(dt) {
        // Match timer
        this.matchTimer -= dt;
        if (this.matchTimer <= 0) {
            this.endMatch();
            return;
        }

        // Player respawn
        if (this.isRespawning) {
            this.respawnTimer -= dt;
            this.ui.updateRespawnCountdown(this.respawnTimer);
            if (this.respawnTimer <= 0) {
                this._respawnPlayer();
            }
        }

        // Update player
        if (!this.player.isDead) {
            this.player.update(dt);
        }

        // Update bots
        this.botManager.update(dt, this.player);

        // Update map (pickups, etc.)
        this.map.update(dt);

        // Update particles
        this.particles.update(dt);

        // Update animations
        this.animations.update(dt);

        // Update UI
        this.ui.updateHUD(this.player, this.matchTimer);
        this.ui.updateMinimap(this.player, this.botManager.bots, this.map.mapSize);

        // Scoreboard (if held)
        if (this._tabDown) {
            this.ui.showScoreboard(this.player, this.botManager.bots);
        }
    }

    // Called when a player bullet hits a bot
    checkBotHit(origin, direction, maxDist) {
        return this.botManager.raycastBots(origin, direction, maxDist);
    }

    // Handle bot damage
    damageBot(bot, damage, headshot) {
        const killed = bot.takeDamage(damage, headshot);

        // Hitmarker
        this.ui.showHitmarker(headshot);
        GameAudio.play(headshot ? 'headshot' : 'hit', 0.5);

        // Damage number
        this.animations.showDamageNumber(bot.position, damage, headshot);

        if (headshot) {
            this.animations.playHeadshotEffect();
        }

        if (killed) {
            this.player.addKill();
            bot.kills; // bot death is handled in bot.die()
            
            const weaponName = this.player.weaponManager.getCurrentWeapon().name;
            this.ui.addKillFeedEntry(this.player.name, bot.name, weaponName, true);
            
            // Kill effect
            this.animations.playKillEffect(bot.position);
            this.particles.createEliminationEffect(bot.position);

            // Kill streak
            if (Utils.streakNames[this.player.killStreak]) {
                this.ui.showKillStreak(this.player.killStreak);
            }
        }
    }

    // Handle explosion damage (grenades, barrels)
    explosionDamage(center, radius, baseDamage) {
        const hits = this.botManager.getBotsInRadius(center, radius);
        for (const { bot, distance } of hits) {
            const falloff = 1 - (distance / radius);
            const damage = baseDamage * falloff;
            const killed = bot.takeDamage(damage);
            
            if (killed) {
                this.player.addKill();
                this.ui.addKillFeedEntry(this.player.name, bot.name, 'Explosion', true);
                this.animations.playKillEffect(bot.position);
                this.particles.createEliminationEffect(bot.position);
            }
        }

        // Player self-damage handled in player grenade code
    }

    // Called when player dies
    onPlayerDeath(killerName) {
        this.isRespawning = true;
        this.respawnTimer = this.respawnDelay;
        this.ui.showRespawnScreen(killerName || 'Unknown');

        // Add to kill feed
        this.ui.addKillFeedEntry(killerName || 'Unknown', this.player.name, '???');

        // Find killer bot and credit them
        if (killerName) {
            for (const bot of this.botManager.bots) {
                if (bot.name === killerName) {
                    bot.kills++;
                    bot.score += 100;
                    break;
                }
            }
        }
    }

    _respawnPlayer() {
        this.isRespawning = false;
        this.ui.hideRespawnScreen();
        
        const spawnPoint = this.map.getRandomSpawnPoint();
        this.player.spawn(spawnPoint);
    }

    pauseGame() {
        if (this.state !== 'playing' || this.isPaused) return;
        
        this.isPaused = true;
        document.exitPointerLock();
        document.body.style.cursor = 'default';
        this.clock.stop();
        this.ui.showPauseScreen();
    }

    resumeGame() {
        if (!this.isPaused) return;
        
        this.isPaused = false;
        document.body.style.cursor = 'none';
        this.clock.start();
        this.ui.hidePauseScreen();
        document.getElementById('game-canvas').requestPointerLock();
    }

    quitToMenu() {
        this.isPaused = false;
        this.state = 'menu';
        document.exitPointerLock();
        document.body.style.cursor = 'default';
        this.clock.stop();
        
        this._cleanup();
        this.ui.hideAllScreens();
        this.ui.showScreen('mainMenu');
    }

    endMatch() {
        this.state = 'gameover';
        document.exitPointerLock();
        document.body.style.cursor = 'default';
        
        this.ui.showGameOver(this.player);
        this.animations.playEndGameEffect(this.player.kills > 5);
    }
}

// ==========================================
// ENTRY POINT
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
