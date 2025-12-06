// core/loader.js
(function(){
  window.Loader = {
    cache: {},
    
    loadJSON(url){
      if(window.Loader.cache[url]){
        return Promise.resolve(window.Loader.cache[url]);
      }
      return fetch(url)
        .then(r => {
          if(!r.ok) throw new Error(`Failed to load ${url}: ${r.status}`);
          return r.json();
        })
        .then(data => {
          window.Loader.cache[url] = data;
          return data;
        });
    },
    
    loadImage(url){
      return new Promise((resolve, reject) => {
        if(window.Loader.cache[url]){
          return resolve(window.Loader.cache[url]);
        }
        const img = new Image();
        img.onload = () => {
          window.Loader.cache[url] = img;
          resolve(img);
        };
        img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
        img.src = url;
      });
    },
    
    loadImages(urls){
      return Promise.all(urls.map(u => window.Loader.loadImage(u)));
    },
    
    loadText(url){
      if(window.Loader.cache[url]){
        return Promise.resolve(window.Loader.cache[url]);
      }
      return fetch(url)
        .then(r => {
          if(!r.ok) throw new Error(`Failed to load ${url}: ${r.status}`);
          return r.text();
        })
        .then(text => {
          window.Loader.cache[url] = text;
          return text;
        });
    }
  };
  console.log('[Loader] ready');
})();
