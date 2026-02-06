/* ==========================================
   WARZONE FURY - Weapon System
   Full weapon definitions, shooting, reloading
   ========================================== */

const WEAPON_TYPES = {
    ASSAULT_RIFLE: 'assault_rifle',
    SMG: 'smg',
    SNIPER: 'sniper',
    SHOTGUN: 'shotgun',
    PISTOL: 'pistol',
    LMG: 'lmg',
    KNIFE: 'knife',
    GRENADE: 'grenade'
};

const WEAPON_DEFS = {
    m4a1: {
        name: 'M4A1',
        type: WEAPON_TYPES.ASSAULT_RIFLE,
        damage: 28,
        headshotMult: 2.5,
        fireRate: 0.1,   // seconds between shots
        reloadTime: 2.2,
        magSize: 30,
        reserveAmmo: 120,
        spread: 0.015,
        recoil: 0.02,
        recoilRecovery: 0.06,
        range: 80,
        moveSpeedMult: 0.9,
        adsSpeedMult: 0.5,
        adsFov: 60,
        sound: 'gunshot_ar',
        auto: true,
        color: 0x555555,
        modelScale: { x: 0.06, y: 0.06, z: 0.4 }
    },
    mp5: {
        name: 'MP5',
        type: WEAPON_TYPES.SMG,
        damage: 22,
        headshotMult: 2.0,
        fireRate: 0.07,
        reloadTime: 1.8,
        magSize: 25,
        reserveAmmo: 150,
        spread: 0.025,
        recoil: 0.015,
        recoilRecovery: 0.08,
        range: 50,
        moveSpeedMult: 0.95,
        adsSpeedMult: 0.6,
        adsFov: 65,
        sound: 'gunshot_smg',
        auto: true,
        color: 0x444444,
        modelScale: { x: 0.05, y: 0.05, z: 0.3 }
    },
    awp: {
        name: 'AWP SNIPER',
        type: WEAPON_TYPES.SNIPER,
        damage: 90,
        headshotMult: 3.0,
        fireRate: 1.5,
        reloadTime: 3.5,
        magSize: 5,
        reserveAmmo: 20,
        spread: 0.001,
        recoil: 0.08,
        recoilRecovery: 0.03,
        range: 200,
        moveSpeedMult: 0.8,
        adsSpeedMult: 0.3,
        adsFov: 20,
        sound: 'gunshot_sniper',
        auto: false,
        hasScope: true,
        color: 0x336633,
        modelScale: { x: 0.05, y: 0.05, z: 0.55 }
    },
    spas12: {
        name: 'SPAS-12',
        type: WEAPON_TYPES.SHOTGUN,
        damage: 15,
        headshotMult: 2.0,
        fireRate: 0.8,
        reloadTime: 2.5,
        magSize: 8,
        reserveAmmo: 32,
        spread: 0.08,
        recoil: 0.06,
        recoilRecovery: 0.04,
        range: 25,
        moveSpeedMult: 0.88,
        adsSpeedMult: 0.55,
        adsFov: 65,
        sound: 'gunshot_shotgun',
        auto: false,
        pellets: 8,
        color: 0x664422,
        modelScale: { x: 0.06, y: 0.06, z: 0.45 }
    },
    deagle: {
        name: 'DEAGLE',
        type: WEAPON_TYPES.PISTOL,
        damage: 45,
        headshotMult: 2.5,
        fireRate: 0.3,
        reloadTime: 1.5,
        magSize: 7,
        reserveAmmo: 42,
        spread: 0.02,
        recoil: 0.04,
        recoilRecovery: 0.05,
        range: 60,
        moveSpeedMult: 1.0,
        adsSpeedMult: 0.7,
        adsFov: 65,
        sound: 'gunshot_pistol',
        auto: false,
        color: 0x888888,
        modelScale: { x: 0.04, y: 0.06, z: 0.2 }
    },
    m249: {
        name: 'M249 SAW',
        type: WEAPON_TYPES.LMG,
        damage: 30,
        headshotMult: 2.0,
        fireRate: 0.08,
        reloadTime: 4.0,
        magSize: 100,
        reserveAmmo: 200,
        spread: 0.03,
        recoil: 0.025,
        recoilRecovery: 0.04,
        range: 70,
        moveSpeedMult: 0.8,
        adsSpeedMult: 0.4,
        adsFov: 60,
        sound: 'gunshot_lmg',
        auto: true,
        color: 0x556644,
        modelScale: { x: 0.07, y: 0.07, z: 0.5 }
    },
    knife: {
        name: 'KNIFE',
        type: WEAPON_TYPES.KNIFE,
        damage: 75,
        headshotMult: 1.5,
        fireRate: 0.5,
        reloadTime: 0,
        magSize: Infinity,
        reserveAmmo: Infinity,
        spread: 0,
        recoil: 0,
        recoilRecovery: 0,
        range: 3,
        moveSpeedMult: 1.1,
        adsSpeedMult: 1.0,
        adsFov: 90,
        sound: 'knife',
        auto: false,
        isMelee: true,
        color: 0xcccccc,
        modelScale: { x: 0.02, y: 0.02, z: 0.2 }
    },
    frag: {
        name: 'FRAG GRENADE',
        type: WEAPON_TYPES.GRENADE,
        damage: 120,
        headshotMult: 1.0,
        fireRate: 1.0,
        reloadTime: 0,
        magSize: 2,
        reserveAmmo: 0,
        spread: 0,
        recoil: 0,
        recoilRecovery: 0,
        range: 5,
        moveSpeedMult: 0.95,
        adsSpeedMult: 1.0,
        adsFov: 90,
        sound: 'explosion',
        auto: false,
        isThrowable: true,
        fuseTime: 3.0,
        throwForce: 20,
        blastRadius: 8,
        color: 0x445544,
        modelScale: { x: 0.08, y: 0.08, z: 0.08 }
    }
};

// Loadout presets
const LOADOUTS = {
    assault: {
        primary: 'm4a1',
        secondary: 'mp5',
        melee: 'knife',
        throwable: 'frag'
    },
    sniper: {
        primary: 'awp',
        secondary: 'deagle',
        melee: 'knife',
        throwable: 'frag'
    },
    rusher: {
        primary: 'spas12',
        secondary: 'mp5',
        melee: 'knife',
        throwable: 'frag'
    },
    engineer: {
        primary: 'm249',
        secondary: 'deagle',
        melee: 'knife',
        throwable: 'frag'
    }
};

class Weapon {
    constructor(weaponId) {
        const def = WEAPON_DEFS[weaponId];
        this.id = weaponId;
        this.def = def;
        this.name = def.name;
        this.currentAmmo = def.magSize;
        this.reserveAmmo = def.reserveAmmo;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.fireTimer = 0;
        this.currentSpread = def.spread;
        this.currentRecoil = 0;
        this.isADS = false;
        
        // Visual model
        this.mesh = null;
        this.muzzlePoint = new THREE.Vector3();
        
        // Animation state
        this.swayX = 0;
        this.swayY = 0;
        this.kickBack = 0;
        this.equipAnim = 0;
    }

    createModel() {
        const def = this.def;
        const group = new THREE.Group();

        if (def.isMelee) {
            // Knife model
            const blade = new THREE.Mesh(
                new THREE.BoxGeometry(0.02, 0.15, 0.01),
                new THREE.MeshLambertMaterial({ color: 0xcccccc })
            );
            blade.position.y = 0.05;
            group.add(blade);

            const handle = new THREE.Mesh(
                new THREE.BoxGeometry(0.025, 0.08, 0.015),
                new THREE.MeshLambertMaterial({ color: 0x333333 })
            );
            handle.position.y = -0.05;
            group.add(handle);
        } else if (def.isThrowable) {
            // Grenade model
            const body = new THREE.Mesh(
                new THREE.SphereGeometry(0.04, 8, 8),
                new THREE.MeshLambertMaterial({ color: def.color })
            );
            group.add(body);
            const pin = new THREE.Mesh(
                new THREE.TorusGeometry(0.015, 0.003, 4, 8),
                new THREE.MeshLambertMaterial({ color: 0x888888 })
            );
            pin.position.y = 0.04;
            group.add(pin);
        } else {
            // Gun model
            const s = def.modelScale;
            
            // Main body
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(s.x, s.y, s.z),
                new THREE.MeshLambertMaterial({ color: def.color })
            );
            group.add(body);

            // Barrel
            const barrel = new THREE.Mesh(
                new THREE.CylinderGeometry(s.x * 0.3, s.x * 0.3, s.z * 0.4, 6),
                new THREE.MeshLambertMaterial({ color: 0x333333 })
            );
            barrel.rotation.x = Math.PI / 2;
            barrel.position.z = -s.z * 0.7;
            group.add(barrel);

            // Magazine
            const mag = new THREE.Mesh(
                new THREE.BoxGeometry(s.x * 0.5, s.y * 1.5, s.x * 0.6),
                new THREE.MeshLambertMaterial({ color: 0x333333 })
            );
            mag.position.y = -s.y * 0.8;
            mag.position.z = s.z * 0.1;
            group.add(mag);

            // Stock (for rifles)
            if (def.type !== WEAPON_TYPES.PISTOL) {
                const stock = new THREE.Mesh(
                    new THREE.BoxGeometry(s.x * 0.9, s.y * 0.8, s.z * 0.3),
                    new THREE.MeshLambertMaterial({ color: 0x442200 })
                );
                stock.position.z = s.z * 0.6;
                stock.position.y = -s.y * 0.1;
                group.add(stock);
            }

            // Scope (for sniper)
            if (def.hasScope) {
                const scope = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.015, 0.015, 0.15, 8),
                    new THREE.MeshLambertMaterial({ color: 0x222222 })
                );
                scope.rotation.x = Math.PI / 2;
                scope.position.y = s.y * 0.8;
                scope.position.z = -s.z * 0.1;
                group.add(scope);

                const lens = new THREE.Mesh(
                    new THREE.CircleGeometry(0.015, 8),
                    new THREE.MeshBasicMaterial({ color: 0x4488ff })
                );
                lens.position.y = s.y * 0.8;
                lens.position.z = -s.z * 0.1 - 0.075;
                group.add(lens);
            }

            // Sight rails
            const sight = new THREE.Mesh(
                new THREE.BoxGeometry(s.x * 0.3, s.y * 0.15, s.z * 0.6),
                new THREE.MeshLambertMaterial({ color: 0x333333 })
            );
            sight.position.y = s.y * 0.55;
            group.add(sight);
        }

        this.mesh = group;
        return group;
    }

    update(dt, isFiring, isMoving, isSprinting) {
        // Fire timer
        if (this.fireTimer > 0) {
            this.fireTimer -= dt;
        }

        // Reload timer
        if (this.isReloading) {
            this.reloadTimer -= dt;
            if (this.reloadTimer <= 0) {
                this.finishReload();
            }
        }

        // Recoil recovery
        this.currentRecoil = Utils.lerp(this.currentRecoil, 0, this.def.recoilRecovery * 60 * dt);

        // Spread management
        let targetSpread = this.def.spread;
        if (isMoving) targetSpread *= 1.5;
        if (isSprinting) targetSpread *= 2.5;
        if (this.isADS) targetSpread *= 0.4;
        if (isFiring) targetSpread += this.currentRecoil;
        this.currentSpread = Utils.lerp(this.currentSpread, targetSpread, 10 * dt);

        // Weapon sway
        const time = performance.now() * 0.001;
        const swayAmount = this.isADS ? 0.001 : 0.003;
        this.swayX = Math.sin(time * 1.5) * swayAmount;
        this.swayY = Math.sin(time * 2) * swayAmount;

        if (isMoving) {
            const bobAmount = isSprinting ? 0.015 : 0.008;
            const bobSpeed = isSprinting ? 12 : 8;
            this.swayX += Math.sin(time * bobSpeed) * bobAmount;
            this.swayY += Math.abs(Math.sin(time * bobSpeed)) * bobAmount;
        }

        // Kick recovery
        this.kickBack = Utils.lerp(this.kickBack, 0, 15 * dt);

        // Equip animation
        if (this.equipAnim > 0) {
            this.equipAnim -= dt * 3;
        }

        // Update visual position
        if (this.mesh) {
            this.mesh.position.x = this.swayX;
            this.mesh.position.y = this.swayY - Math.max(this.equipAnim, 0) * 0.3;
            this.mesh.position.z = -this.kickBack * 0.1;
            this.mesh.rotation.x = -this.kickBack * 0.3;
        }
    }

    canFire() {
        return this.fireTimer <= 0 && 
               !this.isReloading && 
               this.currentAmmo > 0 &&
               this.equipAnim <= 0;
    }

    fire() {
        if (!this.canFire()) return false;
        
        this.currentAmmo--;
        this.fireTimer = this.def.fireRate;
        this.currentRecoil += this.def.recoil;
        this.kickBack = 0.5;
        
        return true;
    }

    startReload() {
        if (this.isReloading || this.currentAmmo === this.def.magSize || this.reserveAmmo <= 0) return false;
        if (this.def.isMelee || this.def.isThrowable) return false;

        this.isReloading = true;
        this.reloadTimer = this.def.reloadTime;
        return true;
    }

    finishReload() {
        const needed = this.def.magSize - this.currentAmmo;
        const available = Math.min(needed, this.reserveAmmo);
        this.currentAmmo += available;
        this.reserveAmmo -= available;
        this.isReloading = false;
        this.reloadTimer = 0;
    }

    cancelReload() {
        this.isReloading = false;
        this.reloadTimer = 0;
    }

    addAmmo(amount) {
        this.reserveAmmo = Math.min(this.reserveAmmo + amount, this.def.reserveAmmo * 2);
    }

    equip() {
        this.equipAnim = 1;
        this.cancelReload();
    }

    getSpreadVector() {
        const spread = this.currentSpread;
        return new THREE.Vector3(
            Utils.random(-spread, spread),
            Utils.random(-spread, spread),
            0
        );
    }
}

class WeaponManager {
    constructor() {
        this.slots = [];
        this.currentSlot = 0;
        this.weaponGroup = new THREE.Group();
    }

    equipLoadout(loadoutName) {
        const loadout = LOADOUTS[loadoutName] || LOADOUTS.assault;
        
        this.slots = [];

        // Clear weapon group
        while (this.weaponGroup.children.length > 0) {
            this.weaponGroup.remove(this.weaponGroup.children[0]);
        }

        // Create weapons
        const weaponIds = [loadout.primary, loadout.secondary, loadout.melee, loadout.throwable];
        weaponIds.forEach(id => {
            const weapon = new Weapon(id);
            const model = weapon.createModel();
            model.visible = false;
            this.weaponGroup.add(model);
            this.slots.push(weapon);
        });

        // Default to primary
        this.currentSlot = 0;
        this.getCurrentWeapon().mesh.visible = true;
        this.getCurrentWeapon().equip();
    }

    getCurrentWeapon() {
        return this.slots[this.currentSlot];
    }

    switchWeapon(slotIndex) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return;
        if (slotIndex === this.currentSlot) return;

        // Hide current
        this.getCurrentWeapon().mesh.visible = false;
        this.getCurrentWeapon().cancelReload();

        // Switch
        this.currentSlot = slotIndex;
        this.getCurrentWeapon().mesh.visible = true;
        this.getCurrentWeapon().equip();
    }

    update(dt, isFiring, isMoving, isSprinting) {
        const weapon = this.getCurrentWeapon();
        if (weapon) {
            weapon.update(dt, isFiring, isMoving, isSprinting);
        }
    }
}
