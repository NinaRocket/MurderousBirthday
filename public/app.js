const statusEl = document.getElementById('status');
const charactersContainer = document.getElementById('characters');

async function fetchCharacters() {
  try {
    statusEl.textContent = 'Loading characters…';
    const res = await fetch('/api/characters');
    if (!res.ok) throw new Error('Failed to load characters');
    const characters = await res.json();
    renderCharacters(characters);
    statusEl.textContent = '';
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Error loading characters. Try refreshing.';
  }
}

function renderCharacters(characters) {
  charactersContainer.innerHTML = '';

  if (!characters.length) {
    charactersContainer.textContent = 'No characters found.';
    return;
  }

  characters.forEach(char => {
    const card = document.createElement('article');
    card.className = 'character-card';
    if (char.claimedBy) {
      card.classList.add('claimed');
    }

    const name = document.createElement('h2');
    name.textContent = char.name;

    const desc = document.createElement('p');
    desc.className = 'description';
    desc.textContent = char.description || '';

    const style = document.createElement('p');
    style.className = 'style';
    style.textContent = char.style || '';

    const status = document.createElement('p');
    status.className = 'claim-status';

    if (char.claimedBy) {
      status.textContent = `Claimed by ${char.claimedBy}`;
    } else {
      status.textContent = 'Available';
    }

    card.appendChild(name);
    card.appendChild(desc);
    card.appendChild(style);
    card.appendChild(status);

    if (!char.claimedBy) {
      const button = document.createElement('button');
      button.textContent = 'Claim this character';
      button.className = 'claim-btn';
      button.addEventListener('click', () => handleClaim(char.id, char.name));
      card.appendChild(button);
    }

    charactersContainer.appendChild(card);
  });
}

async function handleClaim(characterId, characterName) {
  const playerName = prompt(`Enter your name to claim "${characterName}":`);

  if (!playerName || !playerName.trim()) {
    return; // cancelled
  }

  try {
    statusEl.textContent = 'Submitting your claim…';
    const res = await fetch('/api/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterId,
        playerName: playerName.trim()
      })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || 'Could not claim this character.');
      await fetchCharacters();
      statusEl.textContent = '';
      return;
    }

    alert(data.message || `You claimed ${characterName}!`);
    await fetchCharacters();
    statusEl.textContent = '';
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Something went wrong. Try again.';
  }
}

// Kick things off
fetchCharacters();
