/*
 modules/fishAssets.js
 Lightweight fish image mapper. Assumes you placed images in /assets/fish/
 Provide a manual mapping below if filenames are not machine-friendly.
*/

(function(){
  // manual mapping from speciesKey -> filename (exact)
  const MAPPING = {
    "GoldenArowana":"ปลามังกรทอง (Golden Arowana)SR.png",
    "Sturgeon":"ปลาสเตอร์เจียน (Sturgeon)R.png",
    "Arapaima":"ปลาอารามัยป้า (Arapaima)SR.png",
    "ElectricEel":"ปลาไหลไฟฟ้า (Electric Eel)UC.png",
    "AlligatorGar":"ปลาอัลลิเกเตอร์ (Alligator Gar)R.png",
    "Flowerhorn":"ปลาหมอสี (Flowerhorn)UC.png",
    "TigerFish":"ปลาเสือตอ (Tiger Fish)R.png",
    "GiantStingray":"ปลากระเบนราหู (Giant Freshwater Stingray)R.png",
    "Barb":"ปลาตะเพียน (Barb) C.png",
    "Snakehead":"ปลาช่อน (Snakehead)UC.png",
    "EmperorKoi":"ปลาคาร์ฟจักรพรรดิ (Emperor Koi)SSR.png",
    "RainbowTrout":"ปลาเทราต์ (Rainbow Trout)UC.png",
    "Piranha":"ปลาปิรันยา (Piranha)UC.png",
    "Catfish":"ปลาดุก (Catfish) C.png",
    "MekongCatfish":"ปลาบึก (Mekong Giant Catfish)R.png",
    "Goby":"ปลาบู่ (Goby)R.png",
    "Tilapia":"ปลานิล (Nile Tilapia) C.png"
  };

  const ASSET_BASE = 'assets/fish/';

  const assets = { fishImages: {}, speciesMeta: {} };

  function loadImage(url){
    return new Promise((res,rej)=>{
      const img = new Image();
      img.onload = ()=> res(img);
      img.onerror = ()=> { console.warn('image load failed', url); res(null); };
      img.src = url;
    });
  }

  async function init(){
    // load images according to mapping
    for(const k of Object.keys(MAPPING)){
      const file = MAPPING[k];
      const path = ASSET_BASE + file;
      const img = await loadImage(path);
      if(img) {
        assets.fishImages[k] = img;
      } else {
        assets.fishImages[k] = null;
      }
      // register species master (if economy exists)
      const rarity = (file.indexOf('SSR') >= 0) ? 'SSR' : (file.indexOf('SR') >= 0 ? 'SR' : (file.indexOf('UC') >= 0 ? 'UC' : (file.indexOf('R')>=0 ? 'R' : 'C')));
      const basePrice = { 'C':25,'UC':80,'R':220,'SR':650,'SSR':2500 }[rarity] || 20;
      const speciesId = k; // use key as species id in game logic
      const meta = { id: speciesId, name: k, tier: rarity, basePrice: basePrice, image: path };
      assets.speciesMeta[speciesId] = meta;
      if(window.GameSystems && window.GameSystems.economy && typeof window.GameSystems.economy.registerSpecies === 'function'){
        try{ window.GameSystems.economy.registerSpecies(meta); } catch(e){ console.warn('registerSpecies failed', e); }
      }
    }
    // expose assets
    window.GameSystems = window.GameSystems || {};
    window.GameSystems.assets = window.GameSystems.assets || {};
    window.GameSystems.assets.fishImages = assets.fishImages;
    window.GameSystems.assets.speciesMeta = assets.speciesMeta;
    console.log('[FishAssets] loaded', Object.keys(assets.fishImages).length, 'images');
  }

  // auto-init (non-blocking)
  setTimeout(()=> init(), 200);

  // export small API
  window.GameSystems = window.GameSystems || {};
  window.GameSystems.fishAssets = {
    getImage(speciesId){ return (window.GameSystems.assets && window.GameSystems.assets.fishImages) ? window.GameSystems.assets.fishImages[speciesId] : null; },
    getMeta(speciesId){ return (window.GameSystems.assets && window.GameSystems.assets.speciesMeta) ? window.GameSystems.assets.speciesMeta[speciesId] : null; }
  };

})();
