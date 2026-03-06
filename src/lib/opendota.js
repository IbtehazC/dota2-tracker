const API_BASE = 'https://api.opendota.com/api'

// Hero ID to name mapping
export const HERO_NAMES = {
  1: "Anti-Mage", 2: "Axe", 3: "Bane", 4: "Bloodseeker", 5: "Crystal Maiden",
  6: "Drow Ranger", 7: "Earthshaker", 8: "Juggernaut", 9: "Mirana", 10: "Morphling",
  11: "Shadow Fiend", 12: "Phantom Lancer", 13: "Puck", 14: "Pudge", 15: "Razor",
  16: "Sand King", 17: "Storm Spirit", 18: "Sven", 19: "Tiny", 20: "Vengeful Spirit",
  21: "Windranger", 22: "Zeus", 23: "Kunkka", 25: "Lina", 26: "Lion",
  27: "Shadow Shaman", 28: "Slardar", 29: "Tidehunter", 30: "Witch Doctor", 31: "Lich",
  32: "Riki", 33: "Enigma", 34: "Tinker", 35: "Sniper", 36: "Necrophos",
  37: "Warlock", 38: "Beastmaster", 39: "Queen of Pain", 40: "Venomancer", 41: "Faceless Void",
  42: "Wraith King", 43: "Death Prophet", 44: "Phantom Assassin", 45: "Pugna", 46: "Templar Assassin",
  47: "Viper", 48: "Luna", 49: "Dragon Knight", 50: "Dazzle", 51: "Clockwerk",
  52: "Leshrac", 53: "Nature's Prophet", 54: "Lifestealer", 55: "Dark Seer", 56: "Clinkz",
  57: "Omniknight", 58: "Enchantress", 59: "Huskar", 60: "Night Stalker", 61: "Broodmother",
  62: "Bounty Hunter", 63: "Weaver", 64: "Jakiro", 65: "Batrider", 66: "Chen",
  67: "Spectre", 68: "Ancient Apparition", 69: "Doom", 70: "Ursa", 71: "Spirit Breaker",
  72: "Gyrocopter", 73: "Alchemist", 74: "Invoker", 75: "Silencer", 76: "Outworld Destroyer",
  77: "Lycan", 78: "Brewmaster", 79: "Shadow Demon", 80: "Lone Druid", 81: "Chaos Knight",
  82: "Meepo", 83: "Treant Protector", 84: "Ogre Magi", 85: "Undying", 86: "Rubick",
  87: "Disruptor", 88: "Nyx Assassin", 89: "Naga Siren", 90: "Keeper of the Light", 91: "Io",
  92: "Visage", 93: "Slark", 94: "Medusa", 95: "Troll Warlord", 96: "Centaur Warrunner",
  97: "Magnus", 98: "Timbersaw", 99: "Bristleback", 100: "Tusk", 101: "Skywrath Mage",
  102: "Abaddon", 103: "Elder Titan", 104: "Legion Commander", 105: "Techies", 106: "Ember Spirit",
  107: "Earth Spirit", 108: "Underlord", 109: "Terrorblade", 110: "Phoenix", 111: "Oracle",
  112: "Winter Wyvern", 113: "Arc Warden", 114: "Monkey King", 119: "Dark Willow", 120: "Pangolier",
  121: "Grimstroke", 123: "Hoodwink", 126: "Void Spirit", 128: "Snapfire", 129: "Mars",
  131: "Ringmaster", 135: "Dawnbreaker", 136: "Marci", 137: "Primal Beast", 138: "Muerta",
  145: "Kez", 155: "Largo"
}

// Default role by hero
const HERO_DEFAULT_ROLES = {
  // Carries
  1: "carry", 4: "carry", 6: "carry", 8: "carry", 10: "carry", 12: "carry",
  32: "carry", 35: "carry", 41: "carry", 42: "carry", 44: "carry", 48: "carry",
  54: "carry", 56: "carry", 67: "carry", 70: "carry", 72: "carry", 77: "carry",
  80: "carry", 81: "carry", 82: "carry", 89: "carry", 93: "carry", 94: "carry",
  95: "carry", 109: "carry", 113: "carry",
  // Mids
  11: "mid", 13: "mid", 17: "mid", 34: "mid", 39: "mid", 43: "mid",
  46: "mid", 47: "mid", 52: "mid", 59: "mid", 73: "mid", 74: "mid",
  106: "mid", 114: "mid", 126: "mid", 138: "mid",
  // Offlaners
  2: "offlane", 7: "offlane", 16: "offlane", 19: "offlane", 23: "offlane",
  28: "offlane", 29: "offlane", 38: "offlane", 51: "offlane", 55: "offlane",
  60: "offlane", 61: "offlane", 65: "offlane", 69: "offlane", 71: "offlane",
  78: "offlane", 83: "offlane", 85: "offlane", 96: "offlane", 97: "offlane",
  98: "offlane", 99: "offlane", 100: "offlane", 103: "offlane", 104: "offlane",
  105: "offlane", 107: "offlane", 108: "offlane", 110: "offlane", 120: "offlane",
  129: "offlane", 135: "offlane", 136: "offlane", 137: "offlane",
  // Supports (default for others)
}

function getHeroRole(heroId) {
  return HERO_DEFAULT_ROLES[heroId] || "support"
}

function determineWin(playerSlot, radiantWin) {
  const isRadiant = playerSlot < 128
  return (isRadiant && radiantWin) || (!isRadiant && !radiantWin)
}

function getSide(playerSlot) {
  return playerSlot < 128 ? 'Radiant' : 'Dire'
}

// Fetch last N ranked matches for an account
export async function fetchRecentMatches(accountId, limit = 10) {
  const url = `${API_BASE}/players/${accountId}/matches?lobby_type=7&limit=${limit}&project=hero_id&project=player_slot&project=radiant_win&project=duration&project=kills&project=deaths&project=assists&project=start_time&project=game_mode&project=party_size&project=gpm&project=xpm&project=last_hits`

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`OpenDota API error: ${response.status}`)
  }

  const matches = await response.json()

  return matches.map(match => ({
    match_id: match.match_id,
    hero_id: match.hero_id,
    hero_name: HERO_NAMES[match.hero_id] || `Hero ${match.hero_id}`,
    result: determineWin(match.player_slot, match.radiant_win) ? 'W' : 'L',
    side: getSide(match.player_slot),
    duration_minutes: Math.round(match.duration / 60),
    kills: match.kills,
    deaths: match.deaths,
    assists: match.assists,
    gpm: match.gpm,
    xpm: match.xpm,
    last_hits: match.last_hits,
    party_size: match.party_size,
    role: getHeroRole(match.hero_id),
    date: new Date(match.start_time * 1000).toISOString().split('T')[0],
    day_of_week: new Date(match.start_time * 1000).toLocaleDateString('en-US', { weekday: 'short' })
  }))
}

// Fetch single match by ID
export async function fetchMatch(matchId) {
  const url = `${API_BASE}/matches/${matchId}`

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`OpenDota API error: ${response.status}`)
  }

  return response.json()
}

// Fetch last match for an account (most recent ranked)
export async function fetchLastMatch(accountId) {
  const matches = await fetchRecentMatches(accountId, 1)
  return matches[0] || null
}

// Get hero list for dropdown
export function getHeroList() {
  return Object.entries(HERO_NAMES)
    .map(([id, name]) => ({ id: parseInt(id), name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
