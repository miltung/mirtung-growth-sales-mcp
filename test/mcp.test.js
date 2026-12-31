import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.resolve(__dirname, '..', 'src', 'index.js');

function sendJsonRpc(messages) {
    return new Promise((resolve, reject) => {
        const proc = spawn(process.execPath, [ENTRY], {
            env: { ...process.env, APIFY_TOKEN: '', APIFY_API_TOKEN: '' },
            stdio: ['pipe', 'pipe', 'pipe'],
        });
        let stdout = '';
        proc.stdout.on('data', (c) => { stdout += c.toString('utf8'); });
        proc.on('error', reject);
        proc.on('close', () => {
            const parsed = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
                try { return JSON.parse(l); } catch { return null; }
            }).filter(Boolean);
            resolve(parsed);
        });
        for (const m of messages) proc.stdin.write(`${JSON.stringify(m)}\n`);
        proc.stdin.end();
    });
}

test('MCP server initializes and exposes all 5 growth & sales tools', async () => {
    const parsed = await sendJsonRpc([
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'ci', version: '1.0' } } },
        { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    ]);
    assert.equal(parsed.find((m) => m.id === 1)?.result?.serverInfo?.name, 'mirtung-growth-sales-mcp');
    const tools = parsed.find((m) => m.id === 2)?.result?.tools || [];
    assert.deepEqual(tools.map((t) => t.name).sort(), [
        'enrich_company_website_contacts',
        'search_apple_app_store',
        'search_ats_company_jobs',
        'search_shopify_store_catalog',
        'search_yc_startups',
    ]);
});

test('Calling a tool without APIFY_TOKEN returns a graceful error', async () => {
    const parsed = await sendJsonRpc([
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'ci', version: '1.0' } } },
        { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_yc_startups', arguments: { maxResults: 5 } } },
    ]);
    const res = parsed.find((m) => m.id === 2)?.result;
    assert.ok(res?.isError);
    assert.match(res.content[0].text, /Missing APIFY_TOKEN/);
});
