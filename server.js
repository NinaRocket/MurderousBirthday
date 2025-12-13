const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Seed file lives in your repo (committed)
const SEED_FILE = path.join(__dirname, 'characters.json');

// Persistent file lives on Render Disk (survives restarts)
const DATA_FILE = process.env.DATA_FILE || '/data/characters.json';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure persistent file exists (copy seed on first run)
function ensureDataFile() {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    if (!fs.existsSync(DATA_FILE)) {
      fs.copyFileSync(SEED_FILE, DATA_FILE);
      console.log(`Seeded persistent data file at ${DATA_FILE}`);
    } else {
      console.log(`Using persistent data file at ${DATA_FILE}`);
    }
  } catch (err) {
    console.error('Failed to ensure data file:', err);
  }
}

ensureDataFile();

// Helper functions
function readCharacters() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

function writeCharacters(characters) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(characters, null, 2), 'utf8');
}

// GET /api/characters
app.get('/api/characters', (req, res) => {
  try {
    res.json(readCharacters());
  } catch (err) {
    console.error('Error reading characters:', err);
    res.status(500).json({ message: 'Failed to load characters.' });
  }
});

// POST /api/claim
app.post('/api/claim', (req, res) => {
  const { characterId, playerName } = req.body;

  if (!characterId || !playerName || !playerName.trim()) {
    return res.status(400).json({ message: 'characterId and playerName are required.' });
  }

  try {
    const characters = readCharacters();
    const character = characters.find(c => c.id === characterId);

    if (!character) return res.status(404).json({ message: 'Character not found.' });

    if (character.claimedBy) {
      return res.status(409).json({
        message: `Sorry, ${character.name} is already claimed by ${character.claimedBy}.`
      });
    }

    character.claimedBy = playerName.trim();
    character.claimedAt = new Date().toISOString();

    writeCharacters(characters);

    res.json({ message: `You claimed ${character.name}!`, character });
  } catch (err) {
    console.error('Error claiming character:', err);
    res.status(500).json({ message: 'Failed to claim character.' });
  }
});

// OPTIONAL: protect reset with a secret so randos can’t nuke your party
app.post('/api/reset', (req, res) => {
  const adminKey = process.env.ADMIN_KEY;
  if (adminKey && req.headers['x-admin-key'] !== adminKey) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const characters = readCharacters();
    const reset = characters.map(c => ({ ...c, claimedBy: null, claimedAt: null }));
    writeCharacters(reset);
    res.json({ message: 'All claims reset.' });
  } catch (err) {
    console.error('Error resetting characters:', err);
    res.status(500).json({ message: 'Failed to reset characters.' });
  }
});

app.listen(PORT, () => {
  console.log(`Murder mystery character picker running on http://localhost:${PORT}`);
});
