import { pathToFileURL } from 'node:url';

const endpoint = 'https://www.droprfid.com/api/v1/public/mcp';
const protocolVersion = '2025-11-25';
const expectedTools = ['list_recent_sessions', 'list_skus', 'lookup_tag'];
const initialize = {
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion,
    capabilities: {},
    clientInfo: { name: 'droprfid-connector-check', version: '1.0.0' },
  },
};

export async function checkMcp(apiKey, fetchImpl = fetch) {
  async function post(message, expectedStatus, key) {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    };
    if (key) headers.Authorization = `Bearer ${key}`;
    if (message.method !== 'initialize') headers['MCP-Protocol-Version'] = protocolVersion;

    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ jsonrpc: '2.0', ...message }),
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      // Network errors and response bodies can contain sensitive details.
      throw new Error(`${message.method} request failed. Check network access.`);
    }
    if (response.status !== expectedStatus) {
      throw new Error(`${message.method} expected HTTP ${expectedStatus}, received ${response.status}.`);
    }
    if (expectedStatus !== 200) return;

    const reply = await response.json().catch(() => null);
    if (reply?.jsonrpc !== '2.0' || reply.id !== message.id || reply.error || !reply.result) {
      throw new Error(`${message.method} did not return a valid JSON-RPC result.`);
    }
    return reply.result;
  }

  await post(initialize, 401);
  if (!apiKey) return 'Anonymous access denied (401). Set DROP_RFID_API_KEY to check tool discovery.';

  const server = await post(initialize, 200, apiKey);
  if (server.protocolVersion !== protocolVersion) throw new Error('Unexpected MCP protocol version.');
  await post({ method: 'notifications/initialized' }, 202, apiKey);
  const { tools, nextCursor } = await post({ id: 2, method: 'tools/list', params: {} }, 200, apiKey);
  if (nextCursor || !Array.isArray(tools) || tools.length !== expectedTools.length ||
      !expectedTools.every(name => tools.some(tool => tool?.name === name && tool.annotations?.readOnlyHint === true))) {
    throw new Error('Expected exactly the three read-only DropRFID inventory tools.');
  }
  return 'Anonymous access denied (401). All three read-only tools discovered. No tools called.';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await checkMcp(process.env.DROP_RFID_API_KEY));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
