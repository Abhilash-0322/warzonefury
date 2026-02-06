/* ==========================================
   WARZONE FURY - Audio System
   Procedural sound generation using Web Audio API
   ========================================== */

class AudioSystem {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.volume = 0.7;
        this.initialized = false;
        this.sounds = {};
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.volume;
            this.masterGain.connect(this.ctx.destination);
            this.initialized = true;
            this._generateSounds();
        } catch (e) {
            console.warn('Audio not supported:', e);
        }
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.masterGain) {
            this.masterGain.gain.value = vol;
        }
    }

    // Generate procedural sound buffers
    _generateSounds() {
        this.sounds.gunshot_ar = this._createGunshotBuffer(0.15, 200, 0.8);
        this.sounds.gunshot_smg = this._createGunshotBuffer(0.1, 300, 0.6);
        this.sounds.gunshot_sniper = this._createGunshotBuffer(0.4, 100, 1.0);
        this.sounds.gunshot_shotgun = this._createGunshotBuffer(0.25, 150, 0.9);
        this.sounds.gunshot_pistol = this._createGunshotBuffer(0.12, 350, 0.5);
        this.sounds.gunshot_lmg = this._createGunshotBuffer(0.12, 180, 0.75);
        this.sounds.reload = this._createReloadBuffer();
        this.sounds.empty = this._createClickBuffer();
        this.sounds.footstep = this._createFootstepBuffer();
        this.sounds.jump = this._createJumpBuffer();
        this.sounds.land = this._createLandBuffer();
        this.sounds.hit = this._createHitBuffer();
        this.sounds.headshot = this._createHeadshotBuffer();
        this.sounds.kill = this._createKillBuffer();
        this.sounds.death = this._createDeathBuffer();
        this.sounds.explosion = this._createExplosionBuffer();
        this.sounds.build = this._createBuildBuffer();
        this.sounds.pickup = this._createPickupBuffer();
        this.sounds.knife = this._createKnifeBuffer();
        this.sounds.streak = this._createStreakBuffer();
    }

    _createGunshotBuffer(duration, baseFreq, intensity) {
        const sr = this.ctx.sampleRate;
        const len = sr * duration;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const env = Math.exp(-t * 30) * intensity;
            // Mix of noise and low freq for punch
            const noise = (Math.random() * 2 - 1);
            const tone = Math.sin(2 * Math.PI * baseFreq * t * (1 - t * 5));
            const rumble = Math.sin(2 * Math.PI * 60 * t) * 0.3;
            data[i] = (noise * 0.7 + tone * 0.4 + rumble) * env;
        }
        return buffer;
    }

    _createReloadBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.5;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            // Metallic click sounds
            const click1 = t < 0.05 ? Math.sin(2 * Math.PI * 2000 * t) * Math.exp(-t * 80) : 0;
            const click2 = t > 0.2 && t < 0.25 ? Math.sin(2 * Math.PI * 1500 * (t - 0.2)) * Math.exp(-(t - 0.2) * 80) : 0;
            const click3 = t > 0.4 && t < 0.5 ? Math.sin(2 * Math.PI * 1800 * (t - 0.4)) * Math.exp(-(t - 0.4) * 60) * 0.8 : 0;
            data[i] = (click1 + click2 + click3) * 0.5;
        }
        return buffer;
    }

    _createClickBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.05;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            data[i] = Math.sin(2 * Math.PI * 1000 * t) * Math.exp(-t * 100) * 0.3;
        }
        return buffer;
    }

    _createFootstepBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.1;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const noise = (Math.random() * 2 - 1);
            const thud = Math.sin(2 * Math.PI * 80 * t) * 0.5;
            data[i] = (noise * 0.3 + thud) * Math.exp(-t * 40) * 0.2;
        }
        return buffer;
    }

    _createJumpBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.15;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            data[i] = Math.sin(2 * Math.PI * (200 + t * 800) * t) * Math.exp(-t * 20) * 0.15;
        }
        return buffer;
    }

    _createLandBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.2;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const noise = (Math.random() * 2 - 1);
            data[i] = (noise * 0.5 + Math.sin(2 * Math.PI * 60 * t) * 0.5) * Math.exp(-t * 25) * 0.3;
        }
        return buffer;
    }

    _createHitBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.08;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            data[i] = Math.sin(2 * Math.PI * 1200 * t) * Math.exp(-t * 60) * 0.4;
        }
        return buffer;
    }

    _createHeadshotBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.15;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const ding = Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t * 30);
            const crack = (Math.random() * 2 - 1) * Math.exp(-t * 50) * 0.3;
            data[i] = (ding + crack) * 0.5;
        }
        return buffer;
    }

    _createKillBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.3;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const note1 = Math.sin(2 * Math.PI * 800 * t) * (t < 0.1 ? 1 : 0);
            const note2 = Math.sin(2 * Math.PI * 1200 * t) * (t > 0.1 && t < 0.2 ? 1 : 0);
            const note3 = Math.sin(2 * Math.PI * 1600 * t) * (t > 0.2 ? 1 : 0);
            data[i] = (note1 + note2 + note3) * Math.exp(-t * 8) * 0.3;
        }
        return buffer;
    }

    _createDeathBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.5;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const noise = (Math.random() * 2 - 1) * 0.3;
            const low = Math.sin(2 * Math.PI * (300 - t * 200) * t) * 0.5;
            data[i] = (noise + low) * Math.exp(-t * 5) * 0.4;
        }
        return buffer;
    }

    _createExplosionBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.8;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const noise = (Math.random() * 2 - 1);
            const bass = Math.sin(2 * Math.PI * 40 * t) * 0.6;
            const rumble = Math.sin(2 * Math.PI * 80 * t) * 0.3;
            data[i] = (noise * 0.6 + bass + rumble) * Math.exp(-t * 4) * 0.7;
        }
        return buffer;
    }

    _createBuildBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.2;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            data[i] = Math.sin(2 * Math.PI * 600 * t) * Math.exp(-t * 20) * 0.3;
        }
        return buffer;
    }

    _createPickupBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.25;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const sweep = Math.sin(2 * Math.PI * (400 + t * 2000) * t);
            data[i] = sweep * Math.exp(-t * 12) * 0.3;
        }
        return buffer;
    }

    _createKnifeBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.15;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const swoosh = (Math.random() * 2 - 1) * Math.exp(-t * 30);
            const ring = Math.sin(2 * Math.PI * 3000 * t) * Math.exp(-t * 40) * 0.3;
            data[i] = (swoosh * 0.5 + ring) * 0.4;
        }
        return buffer;
    }

    _createStreakBuffer() {
        const sr = this.ctx.sampleRate;
        const len = sr * 0.6;
        const buffer = this.ctx.createBuffer(1, len, sr);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
            const t = i / sr;
            const note1 = Math.sin(2 * Math.PI * 523 * t) * (t < 0.15 ? 1 : 0);
            const note2 = Math.sin(2 * Math.PI * 659 * t) * (t > 0.15 && t < 0.3 ? 1 : 0);
            const note3 = Math.sin(2 * Math.PI * 784 * t) * (t > 0.3 && t < 0.45 ? 1 : 0);
            const note4 = Math.sin(2 * Math.PI * 1047 * t) * (t > 0.45 ? 1 : 0);
            data[i] = (note1 + note2 + note3 + note4) * Math.exp(-t * 3) * 0.25;
        }
        return buffer;
    }

    // Play a sound
    play(name, volume = 1.0, playbackRate = 1.0) {
        if (!this.initialized || !this.sounds[name]) return;
        
        try {
            const source = this.ctx.createBufferSource();
            source.buffer = this.sounds[name];
            source.playbackRate.value = playbackRate + Utils.random(-0.05, 0.05);

            const gain = this.ctx.createGain();
            gain.gain.value = volume;
            
            source.connect(gain);
            gain.connect(this.masterGain);
            source.start(0);
        } catch (e) {
            // Ignore audio errors
        }
    }

    // Play with 3D positional feeling (simple stereo pan)
    play3D(name, listenerPos, listenerAngle, soundPos, volume = 1.0) {
        if (!this.initialized || !this.sounds[name]) return;
        
        const dx = soundPos.x - listenerPos.x;
        const dz = soundPos.z - listenerPos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        
        // Attenuation based on distance
        const maxDist = 80;
        if (dist > maxDist) return;
        const atten = 1 - (dist / maxDist);
        
        // Simple panning
        const angle = Math.atan2(dz, dx) - listenerAngle;
        const pan = Math.sin(angle);
        
        try {
            const source = this.ctx.createBufferSource();
            source.buffer = this.sounds[name];

            const gain = this.ctx.createGain();
            gain.gain.value = volume * atten * atten;

            const panner = this.ctx.createStereoPanner();
            panner.pan.value = Utils.clamp(pan, -1, 1);

            source.connect(gain);
            gain.connect(panner);
            panner.connect(this.masterGain);
            source.start(0);
        } catch (e) {
            // Ignore
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }
}

// Global audio instance
const GameAudio = new AudioSystem();
