import assert from 'node:assert/strict';
import test from 'node:test';
import { checkMcp } from './check-mcp.mjs';

const tools = ['lookup_tag', 'list_skus', 'list_recent_sessions'].map(name => ({
  name, annotations: { readOnlyHint: true },
}));

function fakeServer(list = { tools }) {
  const requests = [];
  async function send(url, options) {
    const message = JSON.parse(options.body);
    requests.push({ url, options, message });
    if (!options.headers.Authorization) return new Response(null, { status: 401 });
    if (message.method === 'notifications/initialized') return new Response(null, { status: 202 });
    const result = message.method === 'initialize' ? { protocolVersion: '2025-11-25' } : list;
    return Response.json({ jsonrpc: '2.0', id: message.id, result });
  }
  return { requests, send };
}

test('without a key, only check anonymous rejection', async () => {
  const { requests, send } = fakeServer();
  assert.match(await checkMcp(undefined, send), /401/);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].options.headers.Authorization, undefined);
});

test('authenticate only after a 401 and stop at discovery', async () => {
  const { requests, send } = fakeServer();
  assert.match(await checkMcp('fake-key', send), /three read-only tools/);
  assert.deepEqual(requests.map(r => r.message.method), [
    'initialize', 'initialize', 'notifications/initialized', 'tools/list',
  ]);
  assert.equal(requests[2].message.id, undefined);
  for (const [i, { url, options }] of requests.entries()) {
    assert.equal(url, 'https://www.droprfid.com/api/v1/public/mcp');
    assert.equal(options.redirect, 'error');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, i === 0 ? undefined : 'Bearer fake-key');
    assert.ok(!options.body.includes('fake-key'));
    if (i >= 2) assert.equal(options.headers['MCP-Protocol-Version'], '2025-11-25');
  }
});

test('stop before sending a key on unexpected anonymous access', async () => {
  let calls = 0;
  await assert.rejects(checkMcp('fake-key', async () => {
    calls++;
    return new Response('sensitive body');
  }), /expected HTTP 401, received 200/);
  assert.equal(calls, 1);
});

test('reject missing, unexpected, writable or paginated tools', async () => {
  for (const list of [
    { tools: tools.slice(1) },
    { tools: [tools[0], ...tools] },
    { tools: [tools[0], tools[0], tools[2]] },
    { tools: [tools[0], { name: 'list_skus' }, tools[2]] },
    { tools, nextCursor: 'more' },
  ]) {
    await assert.rejects(checkMcp('fake-key', fakeServer(list).send), /three read-only/);
  }
});

test('redact network failures and server error details', async () => {
  for (const fail of [
    () => { throw new Error('fake-key'); },
    () => Response.json({ error: 'fake-key' }),
    () => new Response('fake-key', { status: 403 }),
    () => new Response('fake-key'),
  ]) {
    await assert.rejects(checkMcp('fake-key', async (_, { headers }) =>
      headers.Authorization ? fail() : new Response(null, { status: 401 })
    ), error => !error.message.includes('fake-key'));
  }
});
