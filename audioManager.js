/**
 * modules/audioManager.js
 * Web Audio API manager with BGM/SFX channels, fade-in/out, volume control
 */

(function(){
  'use strict';

  const AudioManager = {
    ctx: null,
    bgmGain: null,
    sfxGain: null,
    masterGain: null,
    currentBGM: null,
    currentBGMBuffer: null,
    sfxTracks: [],
    enabled: true,

    /**
     * Initialize audio context and gain nodes
     */
    init: function(){
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        // Master gain
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.0;
        this.masterGain.connect(this.ctx.destination);

        // BGM channel
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.5;
        this.bgmGain.connect(this.masterGain);

        // SFX channel
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.7;
        this.sfxGain.connect(this.masterGain);

        this.enabled = true;
        console.log('[AudioManager] Initialized');
      } catch(err) {
        console.error('[AudioManager] Failed to initialize:', err);
        this.enabled = false;
      }
    },

    /**
     * Play background music (looping)
     */
    playBGM: function(buffer, loop = true){
      if(!this.enabled || !this.ctx) return;

      try {
        // Stop current BGM
        if(this.currentBGM){
          this.currentBGM.stop();
          this.currentBGM = null;
        }

        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = loop;
        src.connect(this.bgmGain);
        src.start(0);

        this.currentBGM = src;
        this.currentBGMBuffer = buffer;
        console.log('[AudioManager] BGM playing');
      } catch(err) {
        console.error('[AudioManager] Failed to play BGM:', err);
      }
    },

    /**
     * Fade BGM to target volume
     */
    fadeBGM: function(targetVolume, duration = 1.0){
      if(!this.enabled || !this.ctx) return;

      try {
        this.bgmGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.bgmGain.gain.linearRampToValueAtTime(
          targetVolume,
          this.ctx.currentTime + duration
        );
        console.log(`[AudioManager] BGM fade to ${targetVolume.toFixed(2)} over ${duration}s`);
      } catch(err) {
        console.error('[AudioManager] Failed to fade BGM:', err);
      }
    },

    /**
     * Stop BGM
     */
    stopBGM: function(){
      if(!this.enabled || !this.ctx) return;

      try {
        if(this.currentBGM){
          this.currentBGM.stop();
          this.currentBGM = null;
          console.log('[AudioManager] BGM stopped');
        }
      } catch(err) {
        console.error('[AudioManager] Failed to stop BGM:', err);
      }
    },

    /**
     * Play sound effect (non-looping)
     */
    playSFX: function(buffer, volume = 1.0){
      if(!this.enabled || !this.ctx) return;

      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;

        // Create gain for individual SFX volume control
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        src.connect(gain);
        gain.connect(this.sfxGain);

        src.start(0);
        this.sfxTracks.push(src);

        // Clean up after playback
        setTimeout(() => {
          this.sfxTracks = this.sfxTracks.filter(t => t !== src);
        }, buffer.duration * 1000 + 100);

        console.log('[AudioManager] SFX playing');
      } catch(err) {
        console.error('[AudioManager] Failed to play SFX:', err);
      }
    },

    /**
     * Set master volume (0–1)
     */
    setMasterVolume: function(vol){
      if(!this.enabled || !this.ctx) return;

      vol = Math.max(0, Math.min(1, vol));
      this.masterGain.gain.value = vol;
      console.log(`[AudioManager] Master volume: ${(vol * 100).toFixed(0)}%`);
    },

    /**
     * Set BGM volume (0–1)
     */
    setBGMVolume: function(vol){
      if(!this.enabled || !this.ctx) return;

      vol = Math.max(0, Math.min(1, vol));
      this.bgmGain.gain.value = vol;
      console.log(`[AudioManager] BGM volume: ${(vol * 100).toFixed(0)}%`);
    },

    /**
     * Set SFX volume (0–1)
     */
    setSFXVolume: function(vol){
      if(!this.enabled || !this.ctx) return;

      vol = Math.max(0, Math.min(1, vol));
      this.sfxGain.gain.value = vol;
      console.log(`[AudioManager] SFX volume: ${(vol * 100).toFixed(0)}%`);
    },

    /**
     * Mute/unmute
     */
    setMute: function(muted){
      if(!this.enabled || !this.ctx) return;

      this.masterGain.gain.value = muted ? 0 : 1.0;
      console.log(`[AudioManager] ${muted ? 'Muted' : 'Unmuted'}`);
    },

    /**
     * Stop all SFX
     */
    stopAllSFX: function(){
      if(!this.enabled) return;

      this.sfxTracks.forEach(src => {
        try { src.stop(); } catch(e) {}
      });
      this.sfxTracks = [];
      console.log('[AudioManager] All SFX stopped');
    }
  };

  // Auto-initialize when loaded
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', () => AudioManager.init());
  } else {
    AudioManager.init();
  }

  window.AudioManager = AudioManager;
  console.log('[AudioManager] Ready — window.AudioManager');
})();
