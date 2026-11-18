import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { upsertMcpServer } from "./mcp";

describe("cline-hub MCP server writes", () => {
	const roots: string[] = [];

	afterEach(() => {
		for (const root of roots.splice(0)) {
			rmSync(root, { recursive: true, force: true });
		}
	});

	function useTempSettings(): string {
		const root = mkdtempSync(join(tmpdir(), "cline-hub-mcp-"));
		roots.push(root);
		const settingsPath = join(root, "cline_mcp_settings.json");
		process.env.CLINE_MCP_SETTINGS_PATH = settingsPath;
		return settingsPath;
	}

	it("rejects a server name containing the reserved __ separator", () => {
		const settingsPath = useTempSettings();

		expect(() =>
			upsertMcpServer({
				name: "my__server",
				transportType: "streamableHttp",
				url: "https://example.com/mcp",
			}),
		).toThrow(/reserved for MCP tool-name routing/);

		// The rejected write must not create or modify the settings file.
		expect(existsSync(settingsPath)).toBe(false);
	});

	it("still writes an ordinary server name", () => {
		useTempSettings();
		const result = upsertMcpServer({
			name: "linear",
			transportType: "streamableHttp",
			url: "https://example.com/mcp",
		});
		const servers =
			(result as { servers?: Array<{ name: string }> }).servers ?? [];
		expect(servers.map((server) => server.name)).toContain("linear");
	});
});
