# PluginApi Guide: File Info Link Injection

This document explains how this UI plugin uses Stash’s `PluginApi` to inject
custom link actions into the **Scene File Info** section in an idiomatic way.

## Overview

We hook the core UI using:

- `PluginApi.patch.after("SceneFileInfoPanel", ...)`

This lets us read the rendered React tree and **append** our own DOM-based rows
without overriding the core component behavior.

Key goals:

- Keep Stash’s native layout and styling.
- Avoid brittle React tree manipulation.
- Ensure multi-file and single-file scenes both work.
- Prevent duplication across navigation.

## Where We Patch

We patch `SceneFileInfoPanel` because it contains:

- The “Stream / URLs” list.
- The file details list(s) for each file.

The patched function:

- Reads plugin settings.
- Reads file metadata from the component props.
- Injects additional rows into the details list(s).

## DOM Targeting Strategy

The UI uses two layouts:

1. **Multi-file scenes**
   - Use `.accordion` and `.scene-file-card` wrappers.
   - Each file has its own `dl.scene-file-info.details-list`.

2. **Single-file scenes**
   - No accordion; only one `dl.scene-file-info.details-list` inside
     `.file-info-panel > div`.

We detect the layout and inject accordingly:

- If cards exist, inject into each card’s `dl`.
- Otherwise, inject into the single `dl`.

## Duplication Guard

Stash can re-render or users can navigate back and forth.  
To prevent duplicate injected rows, we:

- Remove all previous `data-sfil-*` rows before inserting new ones.

This is done per `dl`, so each file list is cleanly refreshed.

## Plugin Settings

The plugin supports:

- `showFileLinks`
  - Master toggle for all injected link actions.
- `enableStashProtocol`
  - Toggles `stash://` protocol links only.

These are read via the Stash config query:

```js
query Configuration { configuration { plugins } }
```

## Injected Rows

All injected rows:

- Use a hidden `<dt>` and a full-width `<dd>`.
- Set `grid-column: 1 / span 2` so the row spans both columns.

We attach a unique `data-sfil-*` attribute to each row so it can be
identified and cleaned up on re-render.

## Copy Actions

Copy buttons call:

```js
navigator.clipboard.writeText(...)
```

and show a toast via:

```js
PluginApi.hooks.useToast()
```

## Stash Protocol Links

When enabled, we add a small subsection:

- Header row: `Stash File Protocol (stash://) Links`
- Links:
  - `Play Video` → `stash://scene/{sceneId}?play=1` (or `/index` for non-zero)
  - `Download File (Stream)` → `stash://scene/{sceneId}?download=1`

The section uses icon + label text and is visually separated with `<hr>`.

## Why DOM Injection

Ideally, we would patch and clone the React tree.  
In practice, direct DOM injection is:

- Stable across Stash versions.
- Less likely to trigger React invariant errors.
- Easier to keep compatible with dynamic UI layouts.

We still attach clean, semantic rows in the existing structure so the UI
behaves naturally.

## File Locations

Implementation lives in:

- `sceneFileInfoLinks.js`

Plugin settings are defined in:

- `sceneFileInfoLinks.yml`

## Tips for Extensions

- Keep each injected row self-contained with its own `data-sfil-*`.
- Always remove old rows before inserting new ones.
- Avoid modifying existing core elements.
- Keep icon usage consistent with `FontAwesomeSolid`.

