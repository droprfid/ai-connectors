"""Build the private ChatGPT ZIP and check the installable marketplace copies."""

import argparse
import json
import re
import struct
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / "plugins/droprfid"
OPENAI = ROOT / "openai"
URL = "https://www.droprfid.com/api/v1/public/mcp"
SKILL = "skills/droprfid-inventory/SKILL.md"


def require(condition, reason):
    if not condition:
        raise SystemExit(reason)


def read(path):
    require(path.resolve() == path, f"Refusing symlink in {path}")
    return path.read_bytes()


def load(path):
    return json.loads(read(path))


def check_manifests(sync):
    manifest = load(OPENAI / "plugin.json")
    ext = manifest["extensions"]["com.openai"]
    ui = ext["interface"]
    require(manifest["name"] == "droprfid", "Unexpected plugin name")
    require(re.fullmatch(r"\d+\.\d+\.\d+", manifest["version"]), "Expected a release version")
    require(0 < len(ui["shortDescription"]) <= 30, "Invalid subtitle length")
    require(0 < len(ui["defaultPrompt"]) <= 3, "Expected 1 to 3 starters")
    for field in ("websiteURL", "privacyPolicyURL", "termsOfServiceURL", "supportURL"):
        require(ui[field].startswith("https://www.droprfid.com/"), f"Unexpected {field}")
    cases = ext["review"]["test_cases"]
    require(len(cases["positive"]) == 5 and len(cases["negative"]) == 3, "Check review cases")
    require("apps" not in ext and "apps" not in manifest, "Unexpected app binding")

    # The Codex CLI reads the environment variable through its native manifest.
    codex = {k: v for k, v in manifest.items() if k not in ("$schema", "extensions")}
    codex.update(interface=ui, skills="./skills", mcpServers="./codex-mcp.json")
    target = PLUGIN / ".codex-plugin/plugin.json"
    if sync:
        target.write_text(json.dumps(codex, indent=2) + "\n", encoding="utf-8")
    require(load(target) == codex, "Run python3 scripts/package.py --sync-codex")

    claude = load(PLUGIN / ".claude-plugin/plugin.json")
    for field in ("name", "version", "repository", "license"):
        require(claude[field] == manifest[field], f"Check Claude {field}")
    require(claude["userConfig"]["api_key"]["sensitive"] is True, "Claude must mask the key")
    require(claude["mcpServers"] == {"droprfid": {
        "type": "http", "url": URL,
        "headers": {"Authorization": "Bearer ${user_config.api_key}"},
    }}, "Check Claude credential reference")
    require(load(PLUGIN / "codex-mcp.json") == {"mcpServers": {"droprfid": {
        "type": "http", "url": URL, "bearer_token_env_var": "DROP_RFID_API_KEY",
    }}}, "Check Codex credential reference")
    require(load(OPENAI / "mcp.json") == {
        "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
        "mcpServers": {"droprfid": {
            "type": "streamable-http", "url": URL,
            "extensions": {"com.openai": {"auth": {"type": "api_key", "headerScheme": "bearer"}}},
        }},
    }, "Check the private ChatGPT connection")
    for folder in (".agents/plugins", ".claude-plugin"):
        catalog = load(ROOT / folder / "marketplace.json")
        item, = catalog["plugins"]
        source = item["source"]
        path = source if isinstance(source, str) else source["path"]
        require(catalog["name"] == "droprfid-plugins" and item["name"] == "droprfid"
                and path == "./plugins/droprfid", f"Check {folder} marketplace")
    return manifest


def package(manifest):
    # Only ship these four files. Never traverse a whole checkout or read an API key.
    files = {
        "plugin.json": read(OPENAI / "plugin.json"),
        "mcp.json": read(OPENAI / "mcp.json"),
        "assets/icon.png": read(PLUGIN / "assets/icon.png"),
        SKILL: read(PLUGIN / SKILL),
    }
    for name, content in files.items():
        require(b"drfid_sk_" not in content, f"Potential credential in {name}")
    ui = manifest["extensions"]["com.openai"]["interface"]
    for field in ("logo", "composerIcon"):
        icon = files[ui[field].removeprefix("./")]
        require(icon.startswith(b"\x89PNG\r\n\x1a\n") and len(icon) <= 5*1024*1024, "Invalid PNG")
        width, height = struct.unpack(">II", icon[16:24])
        require(width == height and 256 <= width <= 4096, "Invalid icon dimensions")
    require(files[SKILL].startswith(b"---\nname: droprfid-inventory\ndescription: "), "Check SKILL.md")

    archive = ROOT / "dist" / f"droprfid-{manifest['version']}.zip"
    archive.parent.mkdir(exist_ok=True)
    with ZipFile(archive, "w") as output:
        for name, content in files.items():
            entry = ZipInfo(name)
            entry.external_attr = 0o100644 << 16
            output.writestr(entry, content, compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as built:
        require(built.namelist() == list(files), "Unexpected ZIP contents")
        for name, content in files.items():
            require(built.read(name) == content, f"ZIP content mismatch in {name}")
    print(f"Verified private plugin package {archive}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sync-codex", action="store_true", help="Refresh the Codex plugin manifest")
    package(check_manifests(parser.parse_args().sync_codex))
