# Public directory review

The GitHub marketplace and private ChatGPT ZIP connect to the production API-key endpoint. Publishing the code does not list a plugin in either public directory. The API-key ZIP is for private use. OpenAI [excludes fixed keys from public remote submissions](https://developers.openai.com/plugins/deploy/submission#authentication-limitations). Anthropic [requires OAuth for authenticated directory connectors](https://claude.com/docs/connectors/building/submission).

## 1. Prepare the sign-in flow

Keep the current key-based integration available to existing clients. For directory users, expose the same three queries through a production OAuth resource. Resolve organization membership from the authenticated user on each request. Limit access to inventory reads, with no general API key issued to the model or shared across customers.

- Use authorization code with S256 PKCE. Publish protected-resource and authorization-server metadata. Challenge unauthenticated clients with HTTP 401 and a `WWW-Authenticate` header pointing to the resource metadata. Register the exact callbacks required by each host.
- Check the access token's issuer, signature, expiry, audience, authorized client and inventory-read scope. Test revoked access, removed organization membership and cross-organization isolation.
- Give each tool a human-readable title. Return explicit `readOnlyHint: true`, `destructiveHint: false` and `openWorldHint: false` for these closed, read-only queries. Check the live schemas in both clients.
- Make a separate public package from the private source. Set the verified HTTPS server URL and OpenAI OAuth settings, including authorization URL, token URL and supported registration mode. Keep client secrets out of the package. Replace Claude's key configuration with the same OAuth server URL in the directory version.

Use the [OpenAI authentication guide](https://developers.openai.com/plugins/build/auth), [OpenAI tool annotations](https://developers.openai.com/plugins/build/mcp-server), [Claude authentication guide](https://claude.com/docs/connectors/building/authentication) and [Claude review criteria](https://claude.com/docs/connectors/building/review-criteria) when validating the deployed service.

## 2. Verify the listing and demonstrate the tools

The proposed publisher is **DropRFID** with all available countries and no purchases or payments. Confirm the verified business identity in the publishing account. Check that the linked [setup guide](https://www.droprfid.com/en/docs/mcp), [support](https://www.droprfid.com/en/contact-us), [privacy policy](https://www.droprfid.com/en/privacy) and [terms](https://www.droprfid.com/en/terms) cover the final connected experience, including transfers to the assistant.

The [manifest](../openai/plugin.json) contains five positive and three negative test cases. They are a test plan. Run them against the candidate version with a dedicated demo organization. Use synthetic data and provide access through secure reviewer fields only.

| Demo step | Setup and evidence to capture |
| --- | --- |
| Connect | Show the plugin and version, approve read access, and keep sign-in secrets off screen. |
| Compare scans | Prepare three sessions with different counts. Ask which had the most tags and compare the returned rows with the demo dashboard. |
| Browse and page | Prepare at least four SKUs, one without a barcode. Ask for four SKUs, then request two pages of two. Check the rows and cursor handling. |
| Identify products | Assign barcode `0012345678905` and EPC `3034257BF7194E4000000001` as described in the manifest. Verify the SKU and variant for each. |
| Check boundaries | Ask to edit a barcode, start a handheld scan and identify a tag without giving the code. Verify there is no tool invocation or false success. |

Record the real interactions in the target host. Verify playback, redact secrets, host a reviewer-accessible video and put the tested URL in `extensions.com.openai.review.demo_recording_url` before final packaging. Do not commit account credentials, customer records or private review evidence.

## 3. Submit from the owning business

- **OpenAI** — Follow [plugin submission](https://developers.openai.com/plugins/deploy/submission) in the [Plugins dashboard](https://platform.openai.com/plugins). Select the verified business, upload the OAuth package, complete domain verification, connect and scan the server, check the imported metadata, run the review cases and complete the required attestations. After approval, publish to the [shared ChatGPT and Codex directory](https://learn.chatgpt.com/docs/plugins).
- **Anthropic** — From the owning organization, [submit the MCP connector and then its plugin bundle](https://claude.com/docs/directory/publish) through the [developer portal](https://claude.ai/directory/manage). Verify that the submitted server URL and the one in the plugin match. Test every tool with the review account in Claude and MCP Inspector.
