// Browser smoke test settings for tests/browser/smoke.mjs (functions run inside the page).
// Tournament -> pick Oli -> belt ladder -> Fight!
module.exports = {
  screens: { splash: '#title', over: '#over', start: '#btnTournament', again: '#overMain' },
  phase: () => window.TKD.shell.phase,
  gameOver: () => window.TKD.shell.gameOver(),
  begin: async (page) => {
    for (const id of ['#btnTournament', '#pickOli', '#btnFight']) {
      await page.click(id, { force: true });
      await page.waitForTimeout(200);
    }
  },
};
