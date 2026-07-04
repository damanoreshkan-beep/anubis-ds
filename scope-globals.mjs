// Tailwind v3 emits two unscopeable globals into the compiled CSS that
// `important: '<scope>'` doesn't touch:
//   1. `*, :before, :after { --tw-…: 0 … }` initialises every CSS custom
//      property the utilities rely on (--tw-shadow, --tw-blur, …).
//   2. `::backdrop { --tw-…: 0 … }` mirrors that for the ::backdrop pseudo.
// Injected into document.head, they reset the host page's --tw-* state and
// silently flatten its shadows / transforms / blurs. Post-process the bundle
// so both rules only apply to widget descendants.
//
// Widget build step: `node scripts/scope-globals.js` where that file is
//   import { scopeGlobals } from '@anubis/ds/scope-globals'
//   scopeGlobals('dist/anubis-<name>.js', '.aw-<name>-scope')
import { readFileSync, writeFileSync } from 'node:fs'

export function scopeGlobals(file, scope) {
    const original = readFileSync(file, 'utf8')
    const replacements = [
        {
            pattern: /\*,:before,:after\{/g,
            replacement: `${scope},${scope} :before,${scope} :after{`,
            label: '*, :before, :after',
        },
        {
            pattern: /::backdrop\{/g,
            replacement: `${scope} ::backdrop{`,
            label: '::backdrop',
        },
    ]

    let patched = original
    let total = 0
    for (const { pattern, replacement, label } of replacements) {
        const matches = patched.match(pattern)
        if (matches) {
            patched = patched.replace(pattern, replacement)
            total += matches.length
            console.log(`  scoped ${matches.length}× ${label}`)
        } else {
            console.log(`  no match for ${label}`)
        }
    }

    if (total === 0) {
        console.warn('No globals found to scope — Tailwind output format may have changed.')
        return
    }

    writeFileSync(file, patched)
    console.log(`Patched ${file} (${total} replacement${total === 1 ? '' : 's'}).`)
}
