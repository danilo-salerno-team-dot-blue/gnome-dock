// SPDX-License-Identifier: GPL-3.0-or-later

import fs from 'node:fs';

const checkOnly = process.argv.includes('--check');
const meta = JSON.parse(fs.readFileSync('metadata.json', 'utf8'));
const version = meta['version-name'];
const desc = meta.description ?? '';

if (!version)
    throw new Error('Missing version-name in metadata.json');
if (!desc.trim() || /[`*_<>#&]/.test(desc))
    throw new Error('metadata.json description must be plain text without Markdown, HTML, or "&" (EGO double-escapes "&" to "&amp;amp;")');

const schema = fs.readFileSync('schemas/org.gnome.shell.extensions.shelf-dock.gschema.xml', 'utf8');
const enumBlock = schema.match(/<enum id="[^"]*dock-style">([\s\S]*?)<\/enum>/)?.[1] ?? '';
const nicks = [...enumBlock.matchAll(/nick="([^"]+)"/g)].map(m => m[1]);
const themeCount = nicks.length;
const familyCount = Math.round(themeCount / 2);

const updates = [
    {
        file: 'README.md',
        rules: [
            [/Release history \(`v[0-9]+\.[0-9]+\.[0-9]+`\)/g, `Release history (\`v${version}\`)`],
            [/\*\*[0-9]+ themes \/ [0-9]+ Dark & Light families\*\*/g, `**${themeCount} themes / ${familyCount} Dark & Light families**`],
            [/\*\*[0-9]+ Dark & Light themes\*\*/g, `**${themeCount} Dark & Light themes**`],
            [/full [0-9]+-theme catalog/g, `full ${themeCount}-theme catalog`],
            [/all [0-9]+ families \/ [0-9]+ Dark & Light themes/g, `all ${familyCount} families / ${themeCount} Dark & Light themes`],
        ],
    },
    {
        file: 'docs/themes.md',
        rules: [
            [/\*\*[0-9]+ themes across [0-9]+ paired Dark & Light families\*\*/g, `**${themeCount} themes across ${familyCount} paired Dark & Light families**`],
        ],
    },
    {
        file: 'docs/configuration.md',
        rules: [
            [/Any of the [0-9]+ theme nicks/g, `Any of the ${themeCount} theme nicks`],
            [/\(e\.g\. `v[0-9]+\.[0-9]+\.[0-9]+`\)/g, `(e.g. \`v${version}\`)`],
        ],
    },
    {
        file: 'assets/architecture.svg',
        rules: [
            [/(GNOME|Shelf) Dock — Runtime Architecture \(v[0-9]+\.[0-9]+\.[0-9]+\)/g, `Shelf Dock — Runtime Architecture (v${version})`],
        ],
    },
    {
        file: 'docs/architecture.html',
        rules: [
            [/(GNOME|Shelf) Dock — Runtime Architecture \(v[0-9]+\.[0-9]+\.[0-9]+\)/g, `Shelf Dock — Runtime Architecture (v${version})`],
        ],
    },
];

const stale = [];
for (const {file, rules} of updates) {
    const orig = fs.readFileSync(file, 'utf8');
    let next = orig;
    for (const [re, replacement] of rules)
        next = next.replace(re, replacement);
    if (next !== orig) {
        if (checkOnly)
            stale.push(file);
        else
            fs.writeFileSync(file, next, 'utf8');
    }
}

if (checkOnly && stale.length > 0) {
    console.error(`Docs out of sync with metadata.json (v${version}) / schema (${themeCount} themes, ${familyCount} families): ${stale.join(', ')}`);
    console.error('Run: make sync-docs');
    process.exit(1);
}

console.log(`Docs sync OK: v${version}, ${themeCount} themes (${familyCount} families)`);
