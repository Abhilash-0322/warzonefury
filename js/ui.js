/* ==========================================
   WARZONE FURY - UI / HUD Manager
   ========================================== */

class UIManager {
    constructor() {
        // Cache DOM elements
        this.screens = {
            mainMenu: document.getElementById('main-menu'),
            loadout: document.getElementById('loadout-screen'),
            settings: document.getElementById('settings-screen'),
            loading: document.getElementById('loading-screen'),
            gameOver: document.getElementById('game-over'),
            respawn: document.getElementById('respawn-screen'),
            pause: document.getElementById('pause-screen'),
        };
        
        this.hud = document.getElementById('game-hud');
        
        // HUD elements
        this.el = {
            healthFill: document.getElementById('health-fill'),
            healthText: document.getElementById('health-text'),
            shieldFill: document.getElementById('shield-fill'),
            shieldText: document.getElementById('shield-text'),
            ammoCurrent: document.getElementById('ammo-current'),
            ammoReserve: document.getElementById('ammo-reserve'),
            weaponName: document.getElementById('weapon-name'),
            scoreValue: document.getElementById('score-value'),
            timerValue: document.getElementById('timer-value'),
            killCount: document.getElementById('kill-count'),
            killFeed: document.getElementById('kill-feed'),
            killStreak: document.getElementById('kill-streak'),
            hitmarker: document.getElementById('hitmarker'),
            crosshair: document.getElementById('crosshair'),
            minimapCanvas: document.getElementById('minimap-canvas'),
            reloadIndicator: document.getElementById('reload-indicator'),
            reloadProgress: document.getElementById('reload-progress'),
            scopeOverlay: document.getElementById('scope-overlay'),
            lowHealthVignette: document.getElementById('low-health-vignette'),
            buildMode: document.getElementById('build-mode'),
            emoteWheel: document.getElementById('emote-wheel'),
            scoreboard: document.getElementById('scoreboard'),
            scoreboardBody: document.getElementById('scoreboard-body'),
            pickupNotify: document.getElementById('pickup-notify'),
            weaponSlots: document.querySelectorAll('.weapon-slot'),
            matWood: document.getElementById('mat-wood'),
            matStone: document.getElementById('mat-stone'),
            matMetal: document.getElementById('mat-metal'),
            respawnCountdown: document.getElementById('respawn-countdown'),
            killedBy: document.getElementById('killed-by'),
            loadingFill: document.getElementById('loading-fill'),
            loadingText: document.getElementById('loading-text'),
            loadingTip: document.getElementById('loading-tip'),
        };

        this.minimapCtx = this.el.minimapCanvas.getContext('2d');
        this.killFeedEntries = [];
        this.hitmarkerTimer = 0;
        this.streakTimer = 0;

        this._setupMenuEvents();
    }

    _setupMenuEvents() {
        // Play button
        document.getElementById('btn-play').addEventListener('click', () => {
            if (window.game) window.game.startGame();
        });

        // Loadout
        document.getElementById('btn-loadout').addEventListener('click', () => {
            this.showScreen('loadout');
        });
        document.getElementById('btn-loadout-back').addEventListener('click', () => {
            this.showScreen('mainMenu');
        });

        // Loadout selection
        document.querySelectorAll('.loadout-card').forEach(card => {
            card.addEventListener('click', () => {
                document.querySelectorAll('.loadout-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                if (window.game) window.game.selectedLoadout = card.dataset.loadout;
            });
        });

        // Settings
        document.getElementById('btn-settings').addEventListener('click', () => {
            this.showScreen('settings');
        });
        document.getElementById('btn-settings-back').addEventListener('click', () => {
            this.showScreen('mainMenu');
        });

        // Settings controls
        document.getElementById('sensitivity').addEventListener('input', (e) => {
            document.getElementById('sens-value').textContent = e.target.value;
            if (window.game) window.game.settings.sensitivity = parseInt(e.target.value);
        });
        document.getElementById('volume').addEventListener('input', (e) => {
            document.getElementById('vol-value').textContent = e.target.value;
            if (window.game) window.game.settings.volume = parseInt(e.target.value) / 100;
            GameAudio.setVolume(parseInt(e.target.value) / 100);
        });
        document.getElementById('fov').addEventListener('input', (e) => {
            document.getElementById('fov-value').textContent = e.target.value;
            if (window.game) window.game.settings.fov = parseInt(e.target.value);
        });
        document.getElementById('crosshair-color').addEventListener('change', (e) => {
            document.querySelectorAll('.ch-line, .ch-dot').forEach(el => {
                el.style.background = e.target.value;
            });
        });

        // Game over buttons
        document.getElementById('btn-play-again').addEventListener('click', () => {
            if (window.game) window.game.startGame();
        });
        document.getElementById('btn-back-menu').addEventListener('click', () => {
            this.showScreen('mainMenu');
        });

        // Pause menu buttons
        document.getElementById('btn-resume').addEventListener('click', () => {
            if (window.game) window.game.resumeGame();
        });
        document.getElementById('btn-pause-settings').addEventListener('click', () => {
            // Toggle settings overlay in pause menu
            const settingsPanel = document.getElementById('settings-screen');
            if (settingsPanel.classList.contains('active')) {
                settingsPanel.classList.remove('active');
            } else {
                settingsPanel.classList.add('active');
            }
        });
        document.getElementById('btn-quit').addEventListener('click', () => {
            if (window.game) window.game.quitToMenu();
        });
    }

    showScreen(name) {
        Object.values(this.screens).forEach(s => s.classList.remove('active'));
        if (this.screens[name]) {
            this.screens[name].classList.add('active');
        }
    }

    hideAllScreens() {
        Object.values(this.screens).forEach(s => s.classList.remove('active'));
    }

    showHUD() {
        this.hud.classList.remove('hidden');
    }

    hideHUD() {
        this.hud.classList.add('hidden');
    }

    // Update HUD with current game state
    updateHUD(player, gameTime) {
        if (!player) return;

        // Health
        const hpPct = (player.health / player.maxHealth) * 100;
        this.el.healthFill.style.width = hpPct + '%';
        this.el.healthText.textContent = Math.ceil(player.health);

        // Shield
        const shPct = (player.shield / player.maxShield) * 100;
        this.el.shieldFill.style.width = shPct + '%';
        this.el.shieldText.textContent = Math.ceil(player.shield);

        // Ammo
        const weapon = player.weaponManager.getCurrentWeapon();
        if (weapon) {
            const ammo = weapon.currentAmmo === Infinity ? '∞' : weapon.currentAmmo;
            const reserve = weapon.reserveAmmo === Infinity ? '∞' : weapon.reserveAmmo;
            this.el.ammoCurrent.textContent = ammo;
            this.el.ammoReserve.textContent = reserve;
            this.el.weaponName.textContent = weapon.name;

            // Low ammo warning
            if (weapon.currentAmmo <= weapon.def.magSize * 0.2 && weapon.currentAmmo !== Infinity) {
                this.el.ammoCurrent.style.color = '#ff4444';
            } else {
                this.el.ammoCurrent.style.color = '#fff';
            }

            // Reload indicator
            if (weapon.isReloading) {
                this.el.reloadIndicator.classList.remove('hidden');
                const progress = 1 - (weapon.reloadTimer / weapon.def.reloadTime);
                const circumference = 2 * Math.PI * 18;
                this.el.reloadProgress.style.strokeDashoffset = circumference * (1 - progress);
            } else {
                this.el.reloadIndicator.classList.add('hidden');
            }

            // Scope overlay
            if (weapon.isADS && weapon.def.hasScope) {
                this.el.scopeOverlay.classList.remove('hidden');
                this.el.crosshair.classList.add('hidden');
            } else {
                this.el.scopeOverlay.classList.add('hidden');
                this.el.crosshair.classList.remove('hidden');
            }

            // Weapon slots highlight
            this.el.weaponSlots.forEach((slot, i) => {
                slot.classList.toggle('active', i === player.weaponManager.currentSlot);
            });

            // Crosshair spread
            const spread = weapon.currentSpread;
            const spreadPx = Math.floor(spread * 300);
            const ch = this.el.crosshair;
            const lines = ch.querySelectorAll('.ch-line');
            if (lines[0]) lines[0].style.top = (-18 - spreadPx) + 'px';
            if (lines[1]) lines[1].style.left = (6 + spreadPx) + 'px';
            if (lines[2]) lines[2].style.top = (6 + spreadPx) + 'px';
            if (lines[3]) lines[3].style.left = (-18 - spreadPx) + 'px';
        }

        // Score and timer
        this.el.scoreValue.textContent = player.score;
        this.el.timerValue.textContent = Utils.formatTime(gameTime);
        this.el.killCount.textContent = player.kills;

        // Low health vignette
        if (player.health < 30) {
            this.el.lowHealthVignette.style.opacity = (1 - player.health / 30) * 0.8;
        } else {
            this.el.lowHealthVignette.style.opacity = 0;
        }

        // Build mode
        if (player.isBuilding) {
            this.el.buildMode.classList.remove('hidden');
            this.el.matWood.textContent = player.materials.wood;
            this.el.matStone.textContent = player.materials.stone;
            this.el.matMetal.textContent = player.materials.metal;
        } else {
            this.el.buildMode.classList.add('hidden');
        }

        // Clean old kill feed entries
        this._cleanKillFeed();
    }

    // Minimap
    updateMinimap(player, bots, mapSize) {
        const ctx = this.minimapCtx;
        const w = 180, h = 180;
        const scale = w / (mapSize * 0.5); // Show ~half the map

        ctx.clearRect(0, 0, w, h);
        
        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, w, h);

        // Center on player
        const cx = w / 2;
        const cy = h / 2;

        // Grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < w; i += 20) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }

        // Draw bots as red dots
        for (const bot of bots) {
            if (bot.isDead) continue;
            const dx = (bot.position.x - player.position.x) * scale;
            const dz = (bot.position.z - player.position.z) * scale;
            
            // Rotate relative to player facing
            const cos = Math.cos(-player.rotation.y);
            const sin = Math.sin(-player.rotation.y);
            const rx = dx * cos - dz * sin;
            const ry = dx * sin + dz * cos;

            const px = cx + rx;
            const py = cy + ry;

            if (px > 0 && px < w && py > 0 && py < h) {
                ctx.fillStyle = '#ff4444';
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Draw player (center, green triangle)
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx - 4, cy + 4);
        ctx.lineTo(cx + 4, cy + 4);
        ctx.closePath();
        ctx.fill();

        // Player direction indicator
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy - 15);
        ctx.stroke();

        // Border
        ctx.strokeStyle = 'rgba(255, 107, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, w, h);
    }

    // Show hitmarker
    showHitmarker(headshot = false) {
        const hm = this.el.hitmarker;
        hm.classList.remove('hidden');
        
        if (headshot) {
            hm.querySelectorAll('.hm-line').forEach(l => l.style.background = '#ff0000');
        } else {
            hm.querySelectorAll('.hm-line').forEach(l => l.style.background = '#ffffff');
        }
        
        // Reset animation
        hm.style.animation = 'none';
        hm.offsetHeight; // trigger reflow
        hm.style.animation = null;

        clearTimeout(this._hitmarkerTimeout);
        this._hitmarkerTimeout = setTimeout(() => {
            hm.classList.add('hidden');
        }, 200);
    }

    // Add kill feed entry
    addKillFeedEntry(killer, victim, weapon, isSelf = false) {
        const entry = document.createElement('div');
        entry.className = 'kill-feed-entry' + (isSelf ? ' self-kill' : '');
        entry.innerHTML = `<span class="killer">${killer}</span><span class="weapon-icon">[${weapon}]</span><span class="victim">${victim}</span>`;
        
        this.el.killFeed.appendChild(entry);
        this.killFeedEntries.push({ el: entry, time: 5 });

        // Max 6 entries
        while (this.el.killFeed.children.length > 6) {
            this.el.killFeed.removeChild(this.el.killFeed.firstChild);
            this.killFeedEntries.shift();
        }
    }

    _cleanKillFeed() {
        for (let i = this.killFeedEntries.length - 1; i >= 0; i--) {
            this.killFeedEntries[i].time -= 0.016;
            if (this.killFeedEntries[i].time <= 0) {
                if (this.killFeedEntries[i].el.parentNode) {
                    this.killFeedEntries[i].el.parentNode.removeChild(this.killFeedEntries[i].el);
                }
                this.killFeedEntries.splice(i, 1);
            }
        }
    }

    // Show kill streak
    showKillStreak(streak) {
        const streakName = Utils.streakNames[streak];
        if (!streakName) return;

        const ks = this.el.killStreak;
        ks.classList.remove('hidden');
        ks.querySelector('.streak-text').textContent = streakName;
        
        clearTimeout(this._streakTimeout);
        this._streakTimeout = setTimeout(() => {
            ks.classList.add('hidden');
        }, 2000);
    }

    // Show damage direction indicator
    showDamageIndicator(attackerPos, player) {
        const dx = attackerPos.x - player.position.x;
        const dz = attackerPos.z - player.position.z;
        const angle = Math.atan2(dz, dx) - player.rotation.y;
        
        const normalized = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        
        let dir;
        if (normalized > Math.PI * 0.25 && normalized < Math.PI * 0.75) dir = 'dmg-bottom';
        else if (normalized > Math.PI * 0.75 && normalized < Math.PI * 1.25) dir = 'dmg-right';
        else if (normalized > Math.PI * 1.25 && normalized < Math.PI * 1.75) dir = 'dmg-top';
        else dir = 'dmg-left';

        const el = document.querySelector('.' + dir);
        if (el) {
            el.classList.add('active');
            setTimeout(() => el.classList.remove('active'), 500);
        }
    }

    // Show pickup notification
    showPickup(text) {
        const notify = this.el.pickupNotify;
        notify.querySelector('.pickup-text').textContent = text;
        notify.classList.remove('hidden');
        
        clearTimeout(this._pickupTimeout);
        this._pickupTimeout = setTimeout(() => {
            notify.classList.add('hidden');
        }, 2000);
    }

    // Scoreboard
    showScoreboard(player, bots) {
        this.el.scoreboard.classList.remove('hidden');
        
        // Build scoreboard data
        const entries = [
            { name: player.name, kills: player.kills, deaths: player.deaths, score: player.score, self: true }
        ];
        for (const bot of bots) {
            entries.push({ name: bot.name, kills: bot.kills, deaths: bot.deaths, score: bot.score, self: false });
        }
        entries.sort((a, b) => b.score - a.score);

        let html = '';
        entries.forEach(e => {
            html += `<tr class="${e.self ? 'self' : ''}">
                <td>${e.name}</td>
                <td>${e.kills}</td>
                <td>${e.deaths}</td>
                <td>${e.score}</td>
            </tr>`;
        });
        this.el.scoreboardBody.innerHTML = html;
    }

    hideScoreboard() {
        this.el.scoreboard.classList.add('hidden');
    }

    // Emote wheel
    showEmoteWheel() {
        this.el.emoteWheel.classList.remove('hidden');
    }

    hideEmoteWheel() {
        this.el.emoteWheel.classList.add('hidden');
    }

    // Respawn screen
    showRespawnScreen(killerName) {
        this.screens.respawn.classList.add('active');
        this.el.killedBy.textContent = `Eliminated by ${killerName}`;
    }

    updateRespawnCountdown(seconds) {
        this.el.respawnCountdown.textContent = Math.ceil(seconds);
    }

    hideRespawnScreen() {
        this.screens.respawn.classList.remove('active');
    }

    // Game over screen
    showGameOver(player) {
        this.screens.gameOver.classList.add('active');
        this.hideHUD();

        document.getElementById('final-kills').textContent = player.kills;
        document.getElementById('final-deaths').textContent = player.deaths;
        document.getElementById('final-score').textContent = player.score;
        
        const accuracy = player.shotsFired > 0 ? 
            Math.round((player.shotsHit / player.shotsFired) * 100) : 0;
        document.getElementById('final-accuracy').textContent = accuracy + '%';

        // XP animation
        const xpAmount = player.kills * 100 + player.score;
        document.getElementById('xp-text').textContent = `+${xpAmount} XP`;
        
        setTimeout(() => {
            document.getElementById('xp-fill').style.width = Math.min((xpAmount / 5000) * 100, 100) + '%';
        }, 500);
    }

    // Loading progress
    updateLoading(progress, text) {
        this.el.loadingFill.style.width = (progress * 100) + '%';
        this.el.loadingText.textContent = text;
    }

    showLoadingScreen() {
        this.screens.loading.classList.add('active');
        this.el.loadingTip.textContent = Utils.randomElement(Utils.loadingTips);
    }

    hideLoadingScreen() {
        this.screens.loading.classList.remove('active');
    }

    showPauseScreen() {
        this.screens.pause.classList.add('active');
    }

    hidePauseScreen() {
        this.screens.pause.classList.remove('active');
    }
}
