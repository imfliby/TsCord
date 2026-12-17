# TsCord

![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)

**TsCord** est un mod client Discord, fork de [Equicord](https://github.com/Equicord/Equicord) (lui-même fork de [Vencord](https://github.com/Vendicated/Vencord)), rebrandé et maintenu ici.

> ⚠️ **Avertissement** — Les mods clients violents les CGU de Discord. Utilisez un compte dédié, jamais votre compte principal. TsCord est fourni tel quel, sans garantie.

## Quoi de neuf par rapport à Equicord ?

- Rebrand complet côté utilisateur : manifest navigateur, nom affiché, page À propos, données locales.
- Toutes les fonctionnalités et plugins d'Equicord sont conservés.
- **4 plugins maison en plus** : **Pomodoro** (`/pomo`), **MessageStats** (`/msgstats`), **EmojiStats** (`/emojistats`) et **AnyDecoration** (décos d'avatar 100% locales, seul toi les vois).
- Les services upstream (cloud, icônes, sons, backend Equicloud) restent utilisés pour que tout fonctionne.

## Installation (extension navigateur)

1. Téléchargez les fichiers dans le dossier [`release/`](https://github.com/imfliby/TsCord/tree/main/release) du dépôt : `TsCord-extension-chrome.zip`, `TsCord-extension-firefox.zip` ou `TsCord.user.js`.
2. Décompressez le zip.
3. Chrome / Edge / Brave : `chrome://extensions` → activez **Mode développeur** → **Charger l'extension non empaquetée** → sélectionnez le dossier décompressé.
4. Firefox : utilisez le fichier userscript `TsCord.user.js` avec un gestionnaire d'userscripts (Tampermonkey / Violentmonkey), ou chargez temporairement via `about:debugging`.

## Installation desktop (Discord stable)

```bash
pnpm i
pnpm inject
```

## Build

```bash
pnpm i
pnpm build          # build desktop
pnpm buildWeb       # build extension navigateur + userscript
```

## Licence

[GPL-3.0-or-later](LICENSE), comme Equicord et Vencord. Tous les crédits plugin reviennent à leurs auteurs respectifs.
