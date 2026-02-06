/* ==========================================
   WARZONE FURY - Utility Functions
   ========================================== */

const Utils = {
    // Random number between min and max
    random(min, max) {
        return Math.random() * (max - min) + min;
    },

    // Random integer between min and max (inclusive)
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // Clamp value between min and max
    clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    },

    // Linear interpolation
    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    // Smooth lerp (ease in-out)
    smoothLerp(a, b, t) {
        t = t * t * (3 - 2 * t);
        return a + (b - a) * t;
    },

    // Distance between two 3D points
    distance3D(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    },

    // Distance between two 2D points
    distance2D(ax, az, bx, bz) {
        const dx = ax - bx;
        const dz = az - bz;
        return Math.sqrt(dx * dx + dz * dz);
    },

    // Angle between two 2D points
    angleBetween(ax, az, bx, bz) {
        return Math.atan2(bz - az, bx - ax);
    },

    // Convert degrees to radians
    degToRad(degrees) {
        return degrees * (Math.PI / 180);
    },

    // Convert radians to degrees
    radToDeg(radians) {
        return radians * (180 / Math.PI);
    },

    // Check if point is within AABB
    pointInAABB(px, py, pz, box) {
        return px >= box.minX && px <= box.maxX &&
               py >= box.minY && py <= box.maxY &&
               pz >= box.minZ && pz <= box.maxZ;
    },

    // AABB collision check
    aabbCollision(a, b) {
        return a.minX <= b.maxX && a.maxX >= b.minX &&
               a.minY <= b.maxY && a.maxY >= b.minY &&
               a.minZ <= b.maxZ && a.maxZ >= b.minZ;
    },

    // Create AABB from position and size
    createAABB(pos, halfWidth, halfHeight, halfDepth) {
        return {
            minX: pos.x - halfWidth,
            maxX: pos.x + halfWidth,
            minY: pos.y - halfHeight,
            maxY: pos.y + halfHeight,
            minZ: pos.z - halfDepth,
            maxZ: pos.z + halfDepth
        };
    },

    // Raycast against AABB - returns distance or null
    raycastAABB(origin, direction, box) {
        let tmin = (box.minX - origin.x) / direction.x;
        let tmax = (box.maxX - origin.x) / direction.x;
        if (tmin > tmax) [tmin, tmax] = [tmax, tmin];

        let tymin = (box.minY - origin.y) / direction.y;
        let tymax = (box.maxY - origin.y) / direction.y;
        if (tymin > tymax) [tymin, tymax] = [tymax, tymin];

        if ((tmin > tymax) || (tymin > tmax)) return null;
        if (tymin > tmin) tmin = tymin;
        if (tymax < tmax) tmax = tymax;

        let tzmin = (box.minZ - origin.z) / direction.z;
        let tzmax = (box.maxZ - origin.z) / direction.z;
        if (tzmin > tzmax) [tzmin, tzmax] = [tzmax, tzmin];

        if ((tmin > tzmax) || (tzmin > tmax)) return null;
        if (tzmin > tmin) tmin = tzmin;

        if (tmin < 0) return null;
        return tmin;
    },

    // Format time MM:SS
    formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    },

    // Random element from array
    randomElement(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    },

    // Easing functions
    easeOutQuad(t) { return t * (2 - t); },
    easeInQuad(t) { return t * t; },
    easeOutCubic(t) { return (--t) * t * t + 1; },
    easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1; },
    easeOutElastic(t) {
        const p = 0.3;
        return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
    },
    easeOutBounce(t) {
        if (t < 1 / 2.75) return 7.5625 * t * t;
        else if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
        else if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
        else return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
    },

    // Color utilities
    hexToRgb(hex) {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return { r, g, b };
    },

    // Generate unique ID
    generateId() {
        return Math.random().toString(36).substr(2, 9);
    },

    // Bot name generator
    botNames: [
        'Shadow_Wolf', 'NightHawk', 'DeathStrike', 'PhantomX',
        'BlazeFury', 'StormBlade', 'IronViper', 'DarkReaper',
        'ThunderBolt', 'CyberNinja', 'GhostRider', 'WarMachine',
        'SilentKill', 'AlphaStrike', 'BulletProof', 'DeadEye',
        'FireStorm', 'IceBreaker', 'JetBlack', 'KillerBee',
        'LaserFocus', 'MadDog', 'NovaStar', 'OmegaForce',
        'PredatorX', 'QuickDraw', 'RazorSharp', 'SkullCrush',
        'TacticalOps', 'UltraMarine', 'VenomStrike', 'WildCard'
    ],

    getRandomBotName() {
        return this.randomElement(this.botNames);
    },

    // Streak names
    streakNames: {
        3: 'TRIPLE KILL!',
        4: 'QUAD KILL!',
        5: 'KILLSTREAK!',
        7: 'DOMINATING!',
        10: 'UNSTOPPABLE!',
        15: 'GODLIKE!',
        20: 'LEGENDARY!'
    },

    // Loading tips
    loadingTips: [
        'TIP: Use cover to avoid enemy fire. Peeking from cover gives you the advantage.',
        'TIP: Headshots deal 2.5x damage. Aim for the head!',
        'TIP: Sprint to move faster, but you cannot shoot while sprinting.',
        'TIP: Crouching reduces your recoil and makes you harder to hit.',
        'TIP: Switch to your pistol for faster movement speed.',
        'TIP: Building walls can provide instant cover in open areas.',
        'TIP: Use the minimap to track enemy positions.',
        'TIP: Reload behind cover to stay safe.',
        'TIP: The sniper rifle can eliminate enemies in one headshot.',
        'TIP: Grenades are effective for clearing rooms and flushing out enemies.'
    ]
};
