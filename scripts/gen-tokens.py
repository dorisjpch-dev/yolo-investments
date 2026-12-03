#!/usr/bin/env python3
"""Genera src/theme/tokens.ts desde design/tokens.json y design/tokens.dark.json."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIGHT_SRC = ROOT / "design" / "tokens.json"
DARK_SRC = ROOT / "design" / "tokens.dark.json"
OUT = ROOT / "src" / "theme" / "tokens.ts"


def camel(key):
    head, *rest = key.split("-")
    return head + "".join(part[:1].upper() + part[1:] for part in rest)


def inline(value):
    if isinstance(value, dict):
        return "{ " + ", ".join(f"{camel(k)}: {inline(v)}" for k, v in value.items()) + " }"
    if isinstance(value, list):
        return "[" + ", ".join(inline(v) for v in value) + "]"
    if isinstance(value, str):
        return f"'{value}'"
    return str(value)


def color_lines(colors):
    return [f"  {camel(k)}: '{v}'," for k, v in colors.items()]


def generate(light, dark):
    out = [
        "// GENERADO por scripts/gen-tokens.py desde los tokens de diseño. No editar a mano.",
        "",
        "export const lightColors = {",
        *color_lines(light["color"]),
        "} as const;",
        "",
        "export type ColorRole = keyof typeof lightColors;",
        "export type Colors = { [K in ColorRole]: string };",
        "",
        "export const darkColors: Colors = {",
        *color_lines(dark["color"]),
        "};",
        "",
        "export const typography = {",
    ]
    for name, t in light["type"].items():
        out.append(
            f"  {camel(name)}: {{ fontSize: {t['size']}, lineHeight: {t['line']}, weight: '{t['weight']}' as const }},"
        )
    out += [
        "} as const;",
        "export type TypeVariant = keyof typeof typography;",
        "",
        f"export const space = {inline(light['space'])} as const;",
        f"export const radius = {inline(light['radius'])} as const;",
        f"export const size = {inline(light['size'])} as const;",
        f"export const motion = {inline({k: light['motion'][k] for k in ('fast', 'base', 'slow')})} as const;",
        "",
        "export const elevation = {",
    ]
    for name, e in light["elevation"].items():
        shadow = {k: v for k, v in e.items() if k != "androidElevation"}
        shadow["elevation"] = e["androidElevation"]
        out.append(f"  {name}: {inline(shadow)},")
    out += ["} as const;", ""]
    return "\n".join(out)


def main():
    light = json.loads(LIGHT_SRC.read_text(encoding="utf-8"))
    dark = json.loads(DARK_SRC.read_text(encoding="utf-8"))
    OUT.write_text(generate(light, dark), encoding="utf-8")
    print(f"Generado {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
