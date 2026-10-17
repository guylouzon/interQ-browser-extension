// run: node test/lib.test.js   (no dependencies; stubs fetch and the extension api)
const assert = require('assert');
const store = {};
let calls = [];
let mode = { probe: { me: '7' }, saveType: 'basic', saveOk: true, saveStatus: 200, saveBody: '{"status":"ok","obj_id":42,"title":"Page T"}', perm: true, probeText: null, probeStatus: 200, throwSave: false };
global.self = global;
global.chrome = {
  storage: { local: { get: async (k) => ({ [k]: store[k] }), set: async (o) => Object.assign(store, o) } },
  permissions: { contains: async () => mode.perm, request: async () => true },
  tabs: { query: async () => [], create: async () => {}, update: async () => {} }
};
global.fetch = async (url, opt) => {
  calls.push({ url, opt });
  if (url.includes('ftype=constants')) {
    return { ok: mode.probeStatus === 200, status: mode.probeStatus, text: async () => mode.probeText !== null ? mode.probeText : JSON.stringify(mode.probe) };
  }
  if (mode.throwSave) throw new Error('net');
  return { type: mode.saveType, ok: mode.saveStatus < 400 && mode.saveType !== 'opaqueredirect', status: mode.saveStatus, text: async () => mode.saveBody };
};
require('../lib/interq.js');
const IQ = global.InterQ;
(async () => {
  assert.deepStrictEqual(IQ.cleanTags(' News, AI ,, ai,tools '), ['news', 'ai', 'tools']);
  assert.deepStrictEqual(IQ.cleanTags(''), []);
  assert.strictEqual(IQ.cleanTags('x'.repeat(100))[0].length, 40);
  assert.strictEqual(IQ.cleanTags(Array.from({ length: 30 }, (_, i) => 't' + i).join(',')).length, 20);
  assert(IQ.isSavable('https://a.com/x?y=1#z')); assert(IQ.isSavable('http://a.com'));
  ['chrome://extensions', 'about:blank', 'file:///a', 'javascript:alert(1)', '', null, 'notaurl'].forEach(u => assert(!IQ.isSavable(u), u));

  // logged in, with tags
  let r = await IQ.save('https://example.com/a?b=1', 'Read Later, AI');
  assert.deepStrictEqual(r, { ok: true, obj_id: 42, title: 'Page T' });
  const post = calls.find(c => c.opt && c.opt.method === 'POST');
  assert(post.url === 'https://interq.link/index.php?route=retailer/obj&otype=item&format=json');
  const p = new URLSearchParams(post.opt.body);
  assert.strictEqual(p.get('iaction'), 'fetchnadd'); assert.strictEqual(p.get('fetchurl'), 'https://example.com/a?b=1'); assert.strictEqual(p.get('tags'), 'read later,ai');
  assert.strictEqual(post.opt.credentials, 'include'); assert.strictEqual(post.opt.redirect, 'manual');
  assert.deepStrictEqual(await IQ.recentTags(), ['read later', 'ai']);

  // no tags: the tags field is not sent
  calls = []; r = await IQ.save('https://example.com/', '');
  assert(r.ok); assert(!new URLSearchParams(calls.find(c => c.opt && c.opt.method === 'POST').opt.body).has('tags'));

  // not logged in: nothing is posted
  calls = []; mode.probe = { me: '' }; r = await IQ.save('https://example.com/', '');
  assert.deepStrictEqual(r, { ok: false, reason: 'login' }); assert(!calls.some(c => c.opt && c.opt.method === 'POST'));
  mode.probe = { me: 0 }; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'login');
  // html instead of json (login page, challenge)
  mode.probeText = '<html>login</html>'; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'login'); mode.probeText = null; mode.probe = { me: '7' };
  // probe fails
  mode.probeStatus = 503; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'network'); mode.probeStatus = 200;
  // no host permission
  mode.perm = false; calls = []; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'access'); assert.strictEqual(calls.length, 0); mode.perm = true;
  // bad url
  assert.strictEqual((await IQ.save('chrome://x', '')).reason, 'url');
  // the save answer decides: only obj_id > 0 is "saved"
  let q = await IQ.save('https://example.com/', ''); assert.deepStrictEqual(q, { ok: true, obj_id: 42, title: 'Page T' });
  assert(calls.filter(c => c.opt && c.opt.method === 'POST').pop().url.endsWith('&format=json'));
  mode.saveBody = '{"status":"error","error":"Failed to fetch: 404"}'; q = await IQ.save('https://example.com/', '');
  assert.deepStrictEqual(q, { ok: false, reason: 'server', message: 'Failed to fetch: 404' });
  mode.saveBody = '{"status":"error","error":"login"}'; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'login');
  mode.saveBody = '{"status":"ok","obj_id":0}'; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'unconfirmed');
  // unpatched server, json-mode session: success has obj_id, failure is the empty template
  mode.saveBody = '{"title":"Page","link":"https://e.com","item_id":0,"obj_id":7,"obj_type":"item"}'; assert.strictEqual((await IQ.save('https://example.com/', '')).obj_id, 7);
  mode.saveBody = '{"item_id":0,"title":"Failed to fetch: 404","link":""}'; assert.strictEqual((await IQ.save('https://example.com/', '')).message, 'Failed to fetch: 404');
  mode.saveBody = '[]'; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'unconfirmed');
  // unpatched server, plain session: a redirect says nothing, so it is NOT reported as saved
  mode.saveType = 'opaqueredirect'; mode.saveStatus = 0; mode.saveBody = ''; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'unconfirmed');
  mode.saveType = 'basic'; mode.saveStatus = 200;
  // server error and network error
  mode.saveStatus = 503; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'server'); mode.saveStatus = 200; mode.saveBody = '{"status":"ok","obj_id":42,"title":"Page T"}';
  mode.throwSave = true; assert.strictEqual((await IQ.save('https://example.com/', '')).reason, 'network');
  console.log('all tests passed');
})().catch(e => { console.error(e); process.exit(1); });
