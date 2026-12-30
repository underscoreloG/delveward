# Delveward

An idle party game about a company of heroes who walk left to right, fight, enter dungeons and get richer by themselves. When you are there, your clicks make them much stronger. Six regions with their own foes and boss, then the same road again, harder and without end.

## Play

**https://underscorelog.github.io/delveward/**

Or download `index.html` and open it in a browser. One file, no install, no network. Progress is saved in that browser (the ? tab can copy a save out and paste it in elsewhere).

![A fight on the road through Amberwood, the first region](screenshots/fight.png)

| | |
|---|---|
| ![Threefold Maw, the boss of the Drowned Chapel](screenshots/boss.png) | ![A bridge in High Skyreach, the last region](screenshots/bridge.png) |
| ![Picking the party](screenshots/pick.png) | |

## Inspiration

Delveward is inspired by [Clickpocalypse 2](https://minmaxia.com/c2/), the idle dungeon game by minmaxia, which was the reference for the party that walks and fights its way from left to right. All code and art here were made for this game.

## Controls

- Click a foe to strike, hold to keep striking. Space strikes the nearest. Strikes build Fervor: more damage and speed for everyone.
- Golden mark: a weak spot, hit exactly there. Red outline on a boss: strike fast to break the heavy blow.
- Click fallen heroes, chests, ore, cages, shrines and thieves.
- 1 to 5 skills, 6 to 0 scrolls, H hold the stage, M sound, Esc closes windows.
- From stage 11 the company can retire for renown, which buys permanent things.

## Build and test

Needs Node 22 or later, no packages. ffmpeg only for the sound check.

    node art/bake.mjs                draws all sprites into src/atlas.js
    node build.mjs                   joins src/ into index.html
    node test/bots.mjs 2 6           how far players of different habits get (hours, seeds)
    node test/retire.mjs 1 8 20 2    seed, hours, minutes stuck before retiring, clicks per second
    node test/soak.mjs 1 40          40 odd parties, looks for broken numbers
    node test/decay.mjs              flags sounds that ring

The other files in `test/` are browser scenarios for a small headless screenshot tool that is not in this repository. Balance lives in `src/data.js`.

## Credits

Sounds are CC0 recordings: Kenney (Impact Sounds, Interface Sounds, Casino Audio) and BigSoundBank (Joseph Sardin).
