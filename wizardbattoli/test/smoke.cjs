// Browser smoke test settings for tests/browser/smoke.mjs (functions run inside the page).
// Play -> level ladder -> Duel!  The over card comes ~2.6 s after the knock-out.
module.exports = {
  screens: { splash: '#title', over: '#over', start: '#btnPlay', again: '#overMain' },
  phase: () => window.WizGame.phase,
  gameOver: () => window.WizGame.gameOver(),
  begin: async (page) => {
    for (const id of ['#btnPlay', '#btnDuel']) {
      await page.click(id, { force: true });
      await page.waitForTimeout(200);
    }
  },
};
