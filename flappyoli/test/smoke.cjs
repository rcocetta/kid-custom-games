// Browser smoke test settings for tests/browser/smoke.mjs (functions run inside the page).
module.exports = {
  screens: { splash: '#splash', over: '#over', start: '#playBtn', again: '#againBtn' },
  startKey: 'Space',
  phase: () => window.FlappyOli.shell.phase,
  gameOver: () => window.FlappyOli.shell.gameOver(),
};
