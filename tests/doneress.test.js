/*
 * Vérification de `lib/doneress.js` sans WhatsApp : un faux client
 * enregistre le message envoyé, et on contrôle le contenu.
 *
 *   node tests/doneress.test.js
 */
const assert = require("assert");
const doneress = require("../lib/doneress");

async function run() {
  const sent = [];
  const rich = {
    sendMessage: async (jid, content, opts) => {
      sent.push({ jid, content, opts });
      return { key: { id: "fake" } };
    },
  };
  const m = { chat: "1203630@g.us", sender: "242000000001@s.whatsapp.net" };

  // 1) Cas normal : commande + victime.
  const out = await doneress({ rich, m, command: "protocolzero", args: ["+242 06 555", "x"] });
  assert.strictEqual(sent.length, 1, "un seul message envoyé");
  assert.strictEqual(sent[0].jid, m.chat);
  assert.ok(sent[0].content.video?.url, "vidéo présente");
  assert.ok(sent[0].content.caption.includes("*protocolzero*"), "commande dans la légende");
  assert.ok(sent[0].content.caption.includes("*24206555*"), "numéro nettoyé");
  assert.strictEqual(out.victims, "24206555");

  // 2) Aucun argument : l'ancienne version plantait sur args[0].replace.
  await doneress({ rich, m, command: "ghost-hard", args: [] });
  assert.ok(sent[1].content.caption.includes("*—*"), "victime absente affichée —");

  // 3) `text` à la place de `args`.
  await doneress({ rich, m, command: "nightmare", text: "242111222" });
  assert.ok(sent[2].content.caption.includes("*242111222*"), "text découpé");

  // 4) Erreurs explicites.
  await assert.rejects(() => doneress({ rich: {}, m }), /sendMessage/);
  await assert.rejects(() => doneress({ rich, m: {} }), /chat/);

  // 5) Un échec d'envoi remonte à l'appelant (await réel).
  await assert.rejects(
    () => doneress({ rich: { sendMessage: async () => { throw new Error("réseau"); } }, m }),
    /réseau/,
  );

  console.log("✅ doneress : 5 cas OK (envoi, sans argument, text, erreurs, échec réseau)");
}

run().catch((error) => {
  console.error("❌ doneress:", error.message);
  process.exit(1);
});
