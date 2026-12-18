# DropRFID AI connectors

**Which of our last three scans recorded the most tags?** Ask in ChatGPT, Codex or Claude. You can also browse your SKU catalog or identify a product from its RFID tag or barcode.

These plugins connect directly to [DropRFID's hosted MCP server](https://www.droprfid.com/en/docs/mcp) over Streamable HTTP. No proxy or SDK installation is required.

| Client | Setup |
| --- | --- |
| Codex CLI | [Add the GitHub marketplace](#codex-cli) and provide a key through the environment |
| Claude Code | [Install the plugin](#claude-code) and configure its masked key field |
| Claude.ai | [Add a custom web connector](#claudeai) with a Bearer key |
| ChatGPT | [Create or connect a private plugin](#chatgpt) where supported |

You can install these plugins directly from GitHub. Public directory listings are [a separate review process](docs/directory.md).

## Before you connect

An organization admin can create a dedicated key in [DropRFID API Keys](https://www.droprfid.com/en/dashboard/admin/api-keys). Use a separate key per client. Revoke it there when you disconnect.

**The three MCP tools are read-only. The organization key can also authorize writes through other DropRFID APIs.** Grant access only to trusted clients and people. Never send a key in a chat message, issue, URL or source file. Check your organization's data-sharing policy before connecting. Tool arguments go to DropRFID and the results go to your assistant.

## Codex CLI

Add the marketplace, then install the plugin.

```sh
codex plugin marketplace add droprfid/ai-connectors
codex plugin add droprfid@droprfid-plugins
```

Start Codex with `DROP_RFID_API_KEY` set. For a one-session prompt in Bash or Zsh, run the following block and paste the key only at the hidden prompt. The subshell keeps it out of the parent shell after Codex exits. Child processes in that session may inherit the environment.

```sh
(
  printf 'DropRFID API key (hidden) '
  IFS= read -rs DROP_RFID_API_KEY || exit 1
  printf '\n'
  export DROP_RFID_API_KEY
  codex
)
```

Open `/plugins` to confirm installation and `/mcp` to check the connection in the new session. A separately launched desktop app may have a different environment. If you already registered the same server manually, use just one connection.

## Claude Code

```sh
claude plugin marketplace add droprfid/ai-connectors
claude plugin install droprfid@droprfid-plugins
```

Start Claude Code and run `/plugin configure droprfid@droprfid-plugins`. Enter only the key in the masked field. Check `/mcp` in a fresh session. See the [plugin guide](plugins/droprfid/README.md) for details.

## Claude.ai

Add a [custom web connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) named **DropRFID** using this URL.

```text
https://www.droprfid.com/api/v1/public/mcp
```

Choose **API key** and **Authorization: Bearer**. Enter the key without a prefix. On Team and Enterprise, people with access to a shared connector use the same credential. Check the audience before enabling it.

## ChatGPT

If you already have the private plugin, open **Plugins**, select **DropRFID**, install it and connect in the credential dialog. Supply only the key. Start a new chat with DropRFID enabled. If your account lacks a private plugin or an API key connection option, use one of the other clients above.

For builders with [Plugin Creator](https://chatgpt.com/plugins/plugin_connector_1p_e1a10c53223481918a42f1510ec46c1e?open_in_app) access, [download the plugin ZIP](https://github.com/droprfid/ai-connectors/releases/download/v0.1.0/droprfid-0.1.0.zip) or build it below. Ask Plugin Creator to save the archive as a private plugin with the included remote MCP connection. The ZIP contains no credentials. Each account connects separately. A GitHub source archive contains the entire repository and cannot be used as the plugin ZIP.

## Try a question

| Ask | Tool | What to check |
| --- | --- | --- |
| “Show the last three sessions with status and tag counts.” | `list_recent_sessions` | Compare with session history. Counts can include the same tag across sessions. |
| “Show five SKUs, then the next five.” | `list_skus` | The second page uses the first page's cursor. Mapped tags do not establish stock on hand. |
| “Which product matches barcode 0012345678905?” | `lookup_tag` | Replace the sample with a real barcode or EPC. Keep leading zeros. |

Lists default to 10 rows and accept 1–50 per request. Only the catalog supports paging. An empty result is different from failed authentication. For HTTP 401, check that the key is active in production and available to this client. For HTTP 429, wait until the time in `X-RateLimit-Reset`.

## Verify and build

From a clone of this repo, use Python 3.10+ and Node.js 20+ with no extra packages.

```sh
python3 scripts/package.py
node scripts/check-mcp.test.mjs
```

The build checks the marketplace entries and credential settings. It writes `dist/droprfid-0.1.0.zip` with the OpenAI manifests, skill and icon. The tests use synthetic responses. To check the live server separately, run the following command.

```sh
node scripts/check-mcp.mjs
```

Without a key this checks only that anonymous requests get HTTP 401. With `DROP_RFID_API_KEY` in the environment it also verifies the three read-only tools through MCP discovery. It never calls an inventory tool or prints the key.

The [OpenAI manifest](openai/plugin.json) holds the common display metadata. Run `python3 scripts/package.py --sync-codex` after changing it and keep the [Claude version](plugins/droprfid/.claude-plugin/plugin.json) in sync. Both marketplaces load the [shared skill](plugins/droprfid/skills/droprfid-inventory/SKILL.md). The [standalone OpenAI configuration](openai/mcp.json) describes a host-managed credential, while the Git plugins use client-specific credential settings.

For direct REST, GraphQL and webhook integrations, see [droprfid/api-client](https://github.com/droprfid/api-client). For help, [contact DropRFID](https://www.droprfid.com/en/contact-us). Please keep credentials and customer records out of GitHub issues.
