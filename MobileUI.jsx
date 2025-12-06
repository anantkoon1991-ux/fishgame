/**
 * ui/MobileUI.jsx
 * React component with Framer Motion animations
 * Drop-in replacement for vanilla ui-hooks.js (optional)
 *
 * Usage:
 * import React from 'react';
 * import { motion } from 'framer-motion';
 * import MobileUI from './ui/MobileUI.jsx';
 *
 * // In your React app
 * <MobileUI />
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const MobileUI = () => {
  const [market, setMarket] = useState({ money: 0, gems: 0, food: 0 });
  const [level, setLevel] = useState(1);
  const [activeNav, setActiveNav] = useState('home');
  const [popups, setPopups] = useState([]);
  const [floats, setFloats] = useState([]);

  const gs = window.GameSystems;

  // === HUD SYNC ===
  useEffect(() => {
    const syncInterval = setInterval(() => {
      if (gs?.market) {
        setMarket({ ...gs.market });
      }
      if (gs?.husbandry?.state?.inventory) {
        const maxLvl = Math.max(...gs.husbandry.state.inventory.map(f => f.level || 1), 1);
        setLevel(maxLvl);
      }
    }, 500);
    return () => clearInterval(syncInterval);
  }, []);

  // === UI EVENT HOOKS ===
  useEffect(() => {
    if (!gs?.ui) {
      window.GameSystems.ui = {};
    }

    gs.ui.onGachaReveal = (rarity, fish) => {
      const id = Date.now();
      setPopups(p => [...p, {
        id,
        type: 'gacha',
        rarity,
        fish,
        duration: 2000
      }]);
      setTimeout(() => setPopups(p => p.filter(x => x.id !== id)), 2500);
    };

    gs.ui.onSell = (fish, price) => {
      const id = Date.now();
      const floatId = `float-${id}`;
      setFloats(f => [...f, {
        id: floatId,
        text: `+${Math.floor(price)} ฿`,
        color: '#ffd700',
        x: -50,
        y: 0
      }]);
      setTimeout(() => setFloats(f => f.filter(x => x.id !== floatId)), 1200);
    };

    gs.ui.onFishDead = (fish) => {
      const id = Date.now();
      setPopups(p => [...p, {
        id,
        type: 'dead',
        fish,
        duration: 2500
      }]);
      setTimeout(() => setPopups(p => p.filter(x => x.id !== id)), 3000);
    };

    gs.ui.onWaterAlarm = (msg) => {
      const id = Date.now();
      setPopups(p => [...p, {
        id,
        type: 'alarm',
        msg,
        duration: 3000
      }]);
      setTimeout(() => setPopups(p => p.filter(x => x.id !== id)), 3500);
    };
  }, []);

  // === HANDLERS ===
  const handleFeed = () => {
    if (!gs?.husbandry?.state?.inventory?.length) {
      alert('No fish to feed');
      return;
    }
    const fish = gs.husbandry.state.inventory[0];
    gs.husbandry.feedFish(fish.id, 5);
    createFloat('−5 Food', '#ff8a6b');
  };

  const handleWater = () => {
    if (!gs?.tankManager) return;
    const tank = gs.tankManager.tanks?.[0];
    if (tank && gs.pondManager) {
      const simTank = gs.pondManager.getTank(tank.simTankId || 1);
      if (simTank) {
        simTank.cleanWater();
        createFloat('Water Treated', '#1e9eff');
      }
    }
  };

  const handleAutoFeed = () => {
    if (!gs?.husbandry?.state) return;
    gs.husbandry.state.autoFeed = !gs.husbandry.state.autoFeed;
    const msg = gs.husbandry.state.autoFeed ? 'Auto Feed ON' : 'Auto Feed OFF';
    createFloat(msg, '#cc55ff');
  };

  const handleMarket = () => {
    if (gs?.marketUI?.open) {
      gs.marketUI.open();
    }
  };

  const handleGacha = () => {
    if (gs?.gacha?.openPullUI) {
      gs.gacha.openPullUI();
    }
  };

  const handleBreed = () => {
    if (gs?.husbandry?.openBreedingUI) {
      gs.husbandry.openBreedingUI();
    }
  };

  const createFloat = (text, color) => {
    const id = `float-${Date.now()}`;
    setFloats(f => [...f, { id, text, color, x: 0, y: 0 }]);
    setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 1200);
  };

  return (
    <div className="mobile-ui">
      {/* Top bar */}
      <motion.div className="top-bar" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="left">
          <button className="icon-btn">☰</button>
        </div>
        <div className="center">
          <div className="title">Aqua Breeder</div>
          <div className="sub">Level {level}</div>
        </div>
        <div className="right hud">
          <motion.div className="hud-item" key={`coins-${market.money}`}>
            💰 {Math.floor(market.money)}
          </motion.div>
          <motion.div className="hud-item" key={`gems-${market.gems}`}>
            💎 {market.gems}
          </motion.div>
          <motion.div className="hud-item" key={`food-${market.food}`}>
            🍖 {market.food}
          </motion.div>
        </div>
      </motion.div>

      {/* Main area */}
      <div className="main-area">
        {/* Quick actions */}
        <motion.div className="quick-actions"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <motion.button
            className="qa-btn"
            whileTap={{ scale: 0.95 }}
            onClick={handleFeed}
          >
            🍗 Feed
          </motion.button>
          <motion.button
            className="qa-btn"
            whileTap={{ scale: 0.95 }}
            onClick={handleWater}
          >
            💧 Treat Water
          </motion.button>
          <motion.button
            className="qa-btn"
            whileTap={{ scale: 0.95 }}
            onClick={handleAutoFeed}
          >
            ⚙️ Auto Feed
          </motion.button>
        </motion.div>

        {/* FABs */}
        <motion.div className="fab-row">
          <motion.button
            className="fab"
            whileTap={{ scale: 0.92 }}
            onClick={handleMarket}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            🛒
          </motion.button>
          <motion.button
            className="fab secondary"
            whileTap={{ scale: 0.92 }}
            onClick={handleGacha}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 }}
          >
            ✨
          </motion.button>
          <motion.button
            className="fab tertiary"
            whileTap={{ scale: 0.92 }}
            onClick={handleBreed}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            👶
          </motion.button>
        </motion.div>
      </div>

      {/* Bottom nav */}
      <motion.div className="bottom-nav"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        {['home', 'tank', 'party', 'breeding', 'settings'].map((name, i) => (
          <motion.button
            key={name}
            className={`nav-btn ${activeNav === name ? 'active' : ''}`}
            onClick={() => setActiveNav(name)}
            whileTap={{ scale: 0.95 }}
          >
            {['🏠 Home', '🐠 Tank', '👥 Party', '🥚 Breed', '⚙️ Settings'][i]}
          </motion.button>
        ))}
      </motion.div>

      {/* Popups */}
      <AnimatePresence>
        {popups.map(popup => {
          if (popup.type === 'gacha') {
            return (
              <motion.div
                key={popup.id}
                className={`popup-card rarity-${popup.rarity}`}
                style={{ position: 'fixed', left: '50%', top: '30%', transform: 'translateX(-50%)' }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div style={{ fontSize: '14px', marginBottom: '12px', color: 'var(--muted)' }}>
                  New Fish!
                </div>
                <div style={{ fontSize: '24px', margin: '8px 0' }}>
                  {popup.fish?.species || 'Unknown'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--accent)' }}>
                  ✨ {popup.rarity.toUpperCase()}
                </div>
              </motion.div>
            );
          } else if (popup.type === 'dead') {
            return (
              <motion.div
                key={popup.id}
                className="popup-card"
                style={{ position: 'fixed', left: '50%', top: '30%', transform: 'translateX(-50%)' }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div style={{ fontSize: '14px', color: 'var(--muted)' }}>
                  Fish Passed Away
                </div>
                <div style={{ fontSize: '16px', margin: '8px 0' }}>
                  {popup.fish?.name || popup.fish?.species}
                </div>
                <div style={{ fontSize: '12px', color: '#ff6b6b' }}>
                  Level {popup.fish?.level || 1}
                </div>
              </motion.div>
            );
          } else if (popup.type === 'alarm') {
            return (
              <motion.div
                key={popup.id}
                className="popup-card"
                style={{ position: 'fixed', left: '50%', top: '30%', transform: 'translateX(-50%)' }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div style={{ fontSize: '12px', color: '#ff6b6b' }}>
                  ⚠️ WATER ALERT
                </div>
                <div style={{ fontSize: '13px', margin: '6px 0' }}>
                  {popup.msg}
                </div>
              </motion.div>
            );
          }
          return null;
        })}
      </AnimatePresence>

      {/* Floating coins */}
      <AnimatePresence>
        {floats.map(float => (
          <motion.div
            key={float.id}
            className="floating-coin"
            style={{ background: float.color }}
            initial={{ opacity: 1, x: 0, y: 0 }}
            animate={{ opacity: 0, x: float.x, y: -80 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
          >
            {float.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default MobileUI;
