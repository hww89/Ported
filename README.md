# Voxel Port (iOS)
iOS wrapper for https://github.com/nowaythisworks/Voxel-Engine (ISC license, per its package.json),
ported with the author's permission. Game files are downloaded at build time, not stored here.
Music credit (from the game): Baddon, Karl Casey.

## Build
1. Upload these files to a GitHub repository, keeping the folders.
2. Actions tab > Build IPA > Run workflow.
3. Download VoxelPort-ipa, unzip it, and sign/install VoxelPort.ipa with your usual sideloading tool.

On a Mac instead: `python3 prepare.py <game folder>`, then `cd ios && xcodegen generate` and open the project.
