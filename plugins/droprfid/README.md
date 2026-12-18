# DropRFID inventory

Ask about your last three scan sessions, browse a page of products, or find the SKU for a scanned EPC or barcode. The plugin provides inventory instructions and connects directly to DropRFID over HTTPS. It runs no local server or installation scripts.

## Before you connect

Ask an organization admin to create a dedicated key in [DropRFID API Keys](https://www.droprfid.com/en/dashboard/admin/api-keys). **The three MCP tools are read-only. The key itself also grants access to public API operations that can change organization data.** Keep it out of chat, shell commands, and source files. Revoke it in API Keys when you stop using the connection.

## Claude Code

Run these commands in a terminal with Claude Code installed.

```sh
claude plugin marketplace add droprfid/ai-connectors
claude plugin install droprfid@droprfid-plugins
```

1. Start Claude Code and run `/plugin configure droprfid@droprfid-plugins`. You can also open **Installed → DropRFID → Configure options** in `/plugin`.
2. Enter the key in the masked **DropRFID API key** field. Claude Code adds the `Bearer` prefix and saves the key in its credential store.
3. Open `/mcp` and check that DropRFID is connected. Ask “Which of my last three scan sessions had the most tags?” Compare the counts with your session history.

If you already configured DropRFID in a project’s `.mcp.json`, keep only one connection to avoid duplicate tools.

## Claude.ai

Installing in the terminal configures Claude Code on that machine. To connect on the web, add a [custom web connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) with the URL below. Select **API key** and **Authorization: Bearer**, then enter only the key. On Team or Enterprise, everyone with access to a connector using a shared key can read the same organization’s data.

```text
https://www.droprfid.com/api/v1/public/mcp
```

## What gets sent

The client sends the key in the authorization header and the tool arguments to the DropRFID endpoint above. Arguments can include a result limit, a catalog cursor, or a scanned code. DropRFID returns matching session, catalog, or product data to your assistant. Read the [DropRFID privacy policy](https://www.droprfid.com/en/privacy) and the [setup guide](https://github.com/droprfid/ai-connectors#readme) for more details and other clients.
