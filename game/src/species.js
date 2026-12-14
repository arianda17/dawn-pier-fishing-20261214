// game/src/species.js — original species definitions + catch rolling.
// Time of day: 'dawn' | 'noon' | 'dusk'
// Each species has a silhouette kind for drawing: 'fin'|'bulb'|'reef'|'whisker'|'tall'|'round'|'sharp'
export const SPECIES = [
  { id:'silver_dawnfish', name:'Silver Dawnfish',  time:['dawn','noon'], rarity:0.24, color:'#cfe3ff', accent:'#eaf4ff', shape:'fin',    minKg:0.3, maxKg:2.2, perKg:60,  rarityTier:'Common' },
  { id:'lantern_catfish', name:'Lantern Catfish', time:['dusk','noon'], rarity:0.15, color:'#7fb3ff', accent:'#bfe0ff', shape:'whisker', minKg:0.8, maxKg:4.5, perKg:80,  rarityTier:'Uncommon' },
  { id:'red_reef_snapper',name:'Red Reef Snapper',time:['noon','dawn'], rarity:0.18, color:'#ff6b5a', accent:'#ffb3a0', shape:'reef',    minKg:0.6, maxKg:3.8, perKg:85,  rarityTier:'Common' },
  { id:'comet_eel',       name:'Comet Eel',       time:'dusk',          rarity:0.07, color:'#ff9df0', accent:'#ffc8f6', shape:'sharp',   minKg:1.5, maxKg:7.0, perKg:120, rarityTier:'Rare' },
  { id:'full_moon_fish',  name:'Full-Moon Fish',  time:'dusk',          rarity:0.03, color:'#ffe9a3', accent:'#fff7d1', shape:'round',   minKg:2.5, maxKg:9.0, perKg:180, rarityTier:'Legendary' },
  { id:'pier_minnow',     name:'Pier Minnow',     time:['dawn','noon','dusk'], rarity:0.30, color:'#9fe8ff', accent:'#ccf4ff', shape:'fin',    minKg:0.15, maxKg:0.9, perKg:45, rarityTier:'Common' },
];
// Normalised availability helpers
export function speciesAvailableAt(s, timeOfDay) {
  if (Array.isArray(s.time)) return s.time.includes(timeOfDay);
  return s.time === timeOfDay;
}
export function rollSpecies(rng, timeOfDay) {
  const pool = SPECIES.filter(s => speciesAvailableAt(s, timeOfDay));
  if (!pool.length) return SPECIES[5];
  const total = pool.reduce((a, s) => a + s.rarity, 0);
  let r = rng() * total;
  for (const s of pool) { r -= s.rarity; if (r <= 0) return s; }
  return pool[0];
}
export function rollCatch(rng, timeOfDay, baitBonus = 0) {
  const sp = rollSpecies(rng, timeOfDay);
  // weight skewed slightly toward mid-range
  const t = (rng() + rng()) * 0.5;
  const weight = +(sp.minKg + (sp.maxKg - sp.minKg) * t).toFixed(2);
  const coins = Math.round(weight * sp.perKg);
  return { species: sp, weight, coins };
}
