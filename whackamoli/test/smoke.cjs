// Browser smoke test settings for tests/browser/smoke.mjs (functions run inside the page).
module.exports = {
  screens: { splash: '#splash', over: '#over', start: '#playBtn', again: '#againBtn' },
  startKey: 'Enter',
  phase: () => window.WhackAMOli.shell.phase,
  gameOver: () => window.WhackAMOli.shell.gameOver(),
};
