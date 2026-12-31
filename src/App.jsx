import { useEffect, useRef, useState } from 'react';
import './App.css';
import { gameCards } from './gameCards';
import piranhaPlant from './images/piranhaPlant.png';
import oneOne from './images/oneOne.png';
import eightFour from './images/eightFour.png';
import bulletBills from './images/bulletBills.png';
import marioFireball from './images/marioFireball.png';
import gameOver from './images/gameOver.gif';
import gameOverAudio from './audio/gameOver.mp3';

const backgrounds = [
  { value: 'none', display: 'None', image: null },
  { value: 'oneOne', display: '1-1', image: oneOne },
  { value: 'eightFour', display: '8-4', image: eightFour },
  { value: 'piranha', display: 'Piranha', image: piranhaPlant },
  { value: 'bulletBills', display: 'Bullet Bill', image: bulletBills },
  { value: 'marioFireball', display: 'Mario Fireball', image: marioFireball },
];

function createBoard() {
  const cards = gameCards.flatMap((card) =>
    [0, 1].map((copy) => ({ ...card, id: `${card.name}-${copy}` }))
  );
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function App() {
  const [board, setBoard] = useState(createBoard);
  const [selected, setSelected] = useState([]);
  const [matched, setMatched] = useState([]);
  const [guessCount, setGuessCount] = useState(0);
  const [background, setBackground] = useState('none');
  const [audioError, setAudioError] = useState(false);
  const audioRef = useRef(null);
  const isGameOver = matched.length === gameCards.length;
  const backgroundImage = backgrounds.find((item) => item.value === background).image;

  useEffect(() => {
    if (selected.length !== 2) return;

    const [first, second] = selected.map((id) => board.find((card) => card.id === id));
    const timer = window.setTimeout(() => {
      if (first.name === second.name) {
        setMatched((current) => [...current, first.name]);
      }
      setGuessCount((count) => count + 1);
      setSelected([]);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [board, selected]);

  useEffect(() => {
    if (!isGameOver) return;

    let active = true;
    audioRef.current.play().catch((error) => {
      console.warn('Unable to play the victory sound:', error);
      if (active) setAudioError(true);
    });
    return () => { active = false; };
  }, [isGameOver]);

  function selectCard(card) {
    if (selected.length === 2 || selected.includes(card.id) || matched.includes(card.name)) return;
    setSelected((current) => [...current, card.id]);
  }

  function restart() {
    setBoard(createBoard());
    setSelected([]);
    setMatched([]);
    setGuessCount(0);
    setAudioError(false);
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
  }

  return (
    <main
      className="game"
      style={{ backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none' }}
    >
      <header className="game-header">
        <h1>Mario Matching Game</h1>
        <p className="guess-count" aria-live="polite">Guess Count: {guessCount}</p>
        <div className="background-control">
          <label htmlFor="background">Choose a background:</label>
          <select id="background" value={background} onChange={(event) => setBackground(event.target.value)}>
            {backgrounds.map((option) => (
              <option key={option.value} value={option.value}>{option.display}</option>
            ))}
          </select>
        </div>
      </header>
      <audio ref={audioRef} src={gameOverAudio} preload="auto" />
      {isGameOver ? (
        <section className="game-over" aria-labelledby="winner-heading">
          <h2 id="winner-heading">You are the winner!</h2>
          <img src={gameOver} alt="Victory celebration" />
          {audioError && <p>Victory sound could not be played by your browser.</p>}
          <button className="restart" onClick={restart}>Restart?</button>
        </section>
      ) : (
        <>
          <section className="grid" aria-label="Matching cards">
            {board.map((card, index) => {
              const isSelected = selected.includes(card.id);
              const isMatched = matched.includes(card.name);
              return (
                <button
                  type="button"
                  key={card.id}
                  className={`card${isSelected ? ' selected' : ''}${isMatched ? ' match' : ''}`}
                  aria-label={isMatched ? `Matched ${card.name}` : isSelected ? `Card ${index + 1}: ${card.name}` : `Card ${index + 1}: hidden`}
                  aria-pressed={isSelected}
                  disabled={isMatched}
                  onClick={() => selectCard(card)}
                >
                  <span className="front" />
                  <span className="back" style={{ backgroundImage: `url(${card.image})` }} />
                </button>
              );
            })}
          </section>
          <button className="restart" onClick={restart}>Restart</button>
        </>
      )}
    </main>
  );
}

export default App;
