# Spell Manager

Gestionnaire de sorts D&D en **Electron + Vue 3 + SQLite**

## Fonctionnalités

- Ajout, édition et suppression de sorts, permettant la création de sorts personnalisés pour toutes les classes
- Assignation de sorts aux personnages afin de constituer un grimoire par personnage
- Filtrage et recherche avancée
  - par nom/description
  - par niveau
  - par école
  - par classe
  - rituel / concentration
- Base SQLite embarquée

## Technologies

- **Electron 28**
- **Vue 3**
- **Pinia**
- **Better-sqlite3**
- **Vite**
- **TypeScript**

## Structure du projet

```
/main            # Processus principal Electron
  db.ts          # Gestion de la base SQLite
  ipcSpells.ts   # IPC Spells
  ipcCharacters  # IPC Characters
  index.ts       # Bootstrap Electron

/renderer        # Vue 3 (UI)
  views          # SpellsView, CharactersView, Create/Edit
  store          # Pinia
  assets         # icônes, images

/shared          # Types TypeScript partagés

preload.ts       # API exposée au renderer
package.json     # Scripts, build config
```

## Lancement en développement

```bash
npm install
npm run dev
```

La base SQLite est stockée dans :

```
C:\Users\<Nom>\AppData\Roaming\spell-manager\spells.db
```

## Build Windows (.exe)

```bash
npm run build:win
```

Release :

```
/release
  SpellManager Setup.exe
  win-unpacked/
```

## Base en production

- `spells.db` embarquée dans l'exe
- Copie automatique dans `%APPDATA%/spell-manager/`

Modifier `spells.db` à la racine permet de pré-remplir avant de build

## Copier la base de dev

1. Quitter l’app
2. Copier :

```
%APPDATA%/spell-manager/spells.db
```

3. Remplacer `./spells.db`
4. `npm run build:win`
