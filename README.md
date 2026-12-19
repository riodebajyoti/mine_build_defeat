# Mine Build Defeat

A Minecraft-inspired survival and building game built with **Three.js**.

## Features
- **Mining & Building**: Voxel-based world interaction.
- **Boss Fight**: Encounter the deadly **ios-2** robot.
- **Free Game Guide**: Ask the robot about crafting, building, and quests.
- **Crafting System**: Gather resources to build structures.

## How to Play
- **ARROW KEYS**: Move
- **SPACE**: Jump
- **LEFT CLICK**: Mine blocks
- **RIGHT CLICK**: Place blocks
- **Q**: Drop the selected item; matching nearby drops merge into a stack
- **W**: Open the items menu
- **T**: Open the Agent console
- **1-5**: Switch inventory slots
- **ESC**: Unlock cursor

## Setup & Installation

Run `npm install` and `npm run dev` to play locally.

## Free Agent Guide

Press **T** or **/** to open the Agent Console, or tap **Agent** on a touchscreen. The guide runs in the game without an account or an API key.

- Ask “How do I build a castle?” for the command, or type `build castle` to actually build it.
- Type `recipes` for ingredients and `craft steel` or `craft Stone Pickaxe` to craft with supplies you already have.
- Ask “Where is the Explorer's Camp?” to find the start of the Lost Beacon quest.
- Existing commands such as `give Diamond 10` and `build tv` still work.

### Guest TV with in-game YouTube

Press **T** and enter `build tv` to place a TV on nearby ground, facing you.

- `tv youtube <video URL or ID>` opens the embedded YouTube player inside the game.
- `tv youtube` opens the player with a video input and remembers the last video.
- `tv on`, `tv off`, `tv home`, `tv status`, and `tv stop` control the nearest TV within eight blocks.
- Use the embedded YouTube controls to play, pause, change volume, or enter fullscreen. **Stop & back to game** removes the player and stops its audio.

Guest playback needs no API key or game sign-in. Paste a video link or ID; full YouTube search is not included. YouTube videos must allow embedding. Playback stays in the game tab; no service shortcuts are used. The 3D TV opens a large in-game viewing panel when used.

TV is in the Blocks & Furniture catalog; `give tv 1` adds one to inventory. Right-click a placed TV to watch; left-click to collect it. Local world saves include placed TVs, power, and the last video ID.


## Adventure update

Original pixel-textured blocks, four exploration locations, and The Lost Beacon quest. Follow the on-screen coordinates to the explorer, ruined watchtower, and crystal cavern. Press **F** or tap **Interact** nearby. Quest progress is saved separately for each world; finishing grants 12 Steel, 3 Cores, and up to 40 health. Existing block edits take precedence over generated landmarks.

Willow farmstead is at X 24 / Z 0, with three farmers, sheep, pigs, and cows. Harvest carrots with F near the crop beds (X 24 / Z -3); they regrow after three active minutes. Wild animals now include all three species.

The accompanying [five-hour movie](https://riodebajyoti.github.io/mine-build-defeat-movie/) visits the new locations during its daytime chapters.
