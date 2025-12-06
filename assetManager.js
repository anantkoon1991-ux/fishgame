/**
 * modules/assetManager.js
 * Universal asset loader with cache, preload, and error reporting
 * Supports: Texture, GLTF, Audio, JSON, Shaders
 */

(function(){
  'use strict';

  if(!window.THREE) {
    console.warn('[AssetManager] Three.js not loaded');
    return;
  }

  const THREE = window.THREE;

  const AssetManager = {
    cache: new Map(),
    loadingPromises: {},
    errorLog: [],

    /**
     * Load texture with caching
     */
    loadTexture: function(path){
      if(this.cache.has(path)){
        return Promise.resolve(this.cache.get(path));
      }

      if(this.loadingPromises[path]){
        return this.loadingPromises[path];
      }

      const loader = new THREE.TextureLoader();
      this.loadingPromises[path] = new Promise((resolve, reject) => {
        loader.load(
          path,
          (tex) => {
            this.cache.set(path, tex);
            delete this.loadingPromises[path];
            console.log(`[AssetManager] Texture loaded: ${path}`);
            resolve(tex);
          },
          undefined,
          (err) => {
            this.errorLog.push({type: 'texture', path, error: err});
            delete this.loadingPromises[path];
            console.error(`[AssetManager] Failed to load texture: ${path}`, err);
            reject(err);
          }
        );
      });

      return this.loadingPromises[path];
    },

    /**
     * Load GLTF model with caching
     */
    loadGLTF: function(path){
      if(this.cache.has(path)){
        return Promise.resolve(this.cache.get(path));
      }

      if(this.loadingPromises[path]){
        return this.loadingPromises[path];
      }

      // Check if GLTFLoader available
      if(!window.THREE || !window.GLTFLoader){
        console.warn('[AssetManager] GLTFLoader not available');
        return Promise.reject(new Error('GLTFLoader not loaded'));
      }

      const loader = new THREE.GLTFLoader();
      this.loadingPromises[path] = new Promise((resolve, reject) => {
        loader.load(
          path,
          (gltf) => {
            this.cache.set(path, gltf);
            delete this.loadingPromises[path];
            console.log(`[AssetManager] GLTF loaded: ${path}`);
            resolve(gltf);
          },
          undefined,
          (err) => {
            this.errorLog.push({type: 'gltf', path, error: err});
            delete this.loadingPromises[path];
            console.error(`[AssetManager] Failed to load GLTF: ${path}`, err);
            reject(err);
          }
        );
      });

      return this.loadingPromises[path];
    },

    /**
     * Load JSON data with caching
     */
    loadJSON: function(path){
      if(this.cache.has(path)){
        return Promise.resolve(this.cache.get(path));
      }

      if(this.loadingPromises[path]){
        return this.loadingPromises[path];
      }

      this.loadingPromises[path] = fetch(path)
        .then(res => {
          if(!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then(json => {
          this.cache.set(path, json);
          delete this.loadingPromises[path];
          console.log(`[AssetManager] JSON loaded: ${path}`);
          return json;
        })
        .catch(err => {
          this.errorLog.push({type: 'json', path, error: err});
          delete this.loadingPromises[path];
          console.error(`[AssetManager] Failed to load JSON: ${path}`, err);
          throw err;
        });

      return this.loadingPromises[path];
    },

    /**
     * Load audio buffer with caching
     */
    loadAudio: function(path, audioContext){
      if(this.cache.has(path)){
        return Promise.resolve(this.cache.get(path));
      }

      if(this.loadingPromises[path]){
        return this.loadingPromises[path];
      }

      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();

      this.loadingPromises[path] = fetch(path)
        .then(res => {
          if(!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then(buf => audioContext.decodeAudioData(buf))
        .then(decoded => {
          this.cache.set(path, decoded);
          delete this.loadingPromises[path];
          console.log(`[AssetManager] Audio loaded: ${path}`);
          return decoded;
        })
        .catch(err => {
          this.errorLog.push({type: 'audio', path, error: err});
          delete this.loadingPromises[path];
          console.error(`[AssetManager] Failed to load audio: ${path}`, err);
          throw err;
        });

      return this.loadingPromises[path];
    },

    /**
     * Load shader source (text file)
     */
    loadShader: function(path){
      if(this.cache.has(path)){
        return Promise.resolve(this.cache.get(path));
      }

      if(this.loadingPromises[path]){
        return this.loadingPromises[path];
      }

      this.loadingPromises[path] = fetch(path)
        .then(res => {
          if(!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.text();
        })
        .then(shader => {
          this.cache.set(path, shader);
          delete this.loadingPromises[path];
          console.log(`[AssetManager] Shader loaded: ${path}`);
          return shader;
        })
        .catch(err => {
          this.errorLog.push({type: 'shader', path, error: err});
          delete this.loadingPromises[path];
          console.error(`[AssetManager] Failed to load shader: ${path}`, err);
          throw err;
        });

      return this.loadingPromises[path];
    },

    /**
     * Preload multiple assets by type inference
     */
    preload: function(list, audioContext){
      console.log(`[AssetManager] Preloading ${list.length} assets...`);
      
      return Promise.allSettled(
        list.map(item => {
          if(/\.gltf|\.glb/i.test(item)) {
            return this.loadGLTF(item);
          } else if(/\.json/i.test(item)) {
            return this.loadJSON(item);
          } else if(/\.mp3|\.wav|\.ogg/i.test(item)) {
            return this.loadAudio(item, audioContext);
          } else if(/\.vert|\.frag|\.glsl/i.test(item)) {
            return this.loadShader(item);
          } else {
            // Default to texture
            return this.loadTexture(item);
          }
        })
      ).then(results => {
        const success = results.filter(r => r.status === 'fulfilled').length;
        const failed = results.filter(r => r.status === 'rejected').length;
        console.log(`[AssetManager] Preload complete: ${success} success, ${failed} failed`);
        return {success, failed, results};
      });
    },

    /**
     * Get cached asset
     */
    get: function(path){
      return this.cache.get(path) || null;
    },

    /**
     * Clear specific cache entry
     */
    clear: function(path){
      if(path){
        this.cache.delete(path);
        console.log(`[AssetManager] Cleared: ${path}`);
      } else {
        // Clear all
        this.cache.clear();
        this.errorLog = [];
        console.log('[AssetManager] Cache cleared');
      }
    },

    /**
     * Get error report
     */
    getErrorReport: function(){
      return {
        totalErrors: this.errorLog.length,
        errors: this.errorLog
      };
    },

    /**
     * Get cache stats
     */
    getStats: function(){
      return {
        cacheSize: this.cache.size,
        errorCount: this.errorLog.length,
        paths: Array.from(this.cache.keys())
      };
    }
  };

  window.AssetManager = AssetManager;
  console.log('[AssetManager] Ready — window.AssetManager');
})();
