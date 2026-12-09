// Harnais de test : un socket factice, pour exercer l'endpoint sans WhatsApp.
process.env.DATA_DIR = '/tmp/cbtest';
process.env.PORT = '3311';
process.env.CHECK_SECRET = 'secret-test';
process.env.PURGE_SESSION_ON_BOOT = '0';

const pairLib = require('/tmp/ciabot/pair.js');
let calls = 0;
pairLib.getLiveSocket = () => ({
  number: '242000000000',
  sock: {
    onWhatsApp: async (jid) => {
      calls += 1;
      // Le numéro 242065141056 existe, les autres non.
      return [{ exists: jid.startsWith('242065'), jid }];
    },
  },
});
require('/tmp/ciabot/server.js');
console.log('calls au démarrage:', calls);
setTimeout(() => process.exit(0), 25000);
