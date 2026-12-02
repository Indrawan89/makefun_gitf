[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Indrawan89/makefun_gitf/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Indrawan89/makefun_gitf/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Verdant Vale — Four-Season Garden

A complete, original gardening game that runs offline in a desktop browser from
static files. Plant, water and harvest across four seasons — reach **1,500
coins** before Winter ends to win the Harvest Festival.

## How to play

- **Plant:** click a seed packet (or press 1–5), then click an empty bed.
- **Water:** pick the watering can (W), then click a bed. Crops only grow when
  the soil is wet — rain sometimes soaks every bed for free.
- **Harvest:** ripe crops glow gold and shout READY! — click them for coins
  (double when the crop is in season) and a big score popup.
- **Weeds:** pull them by clicking — a weedy bed grows at half speed.
- **End Day** (Space): crops grow, moisture dries, two fresh seeds arrive.
  A year is 20 days: 5 days per season.

## Crops

| Crop | Days | Coins | In season |
| --- | --- | --- | --- |
| Radish | 2 | 40 | Spring ×2 |
| Tomato | 3 | 70 | Summer ×2 |
| Corn | 4 | 90 | Any season |
| Frost Berry | 4 | 110 | Winter ×2 |
| Pumpkin | 5 | 150 | Autumn ×2 |

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Screenshots are real renders of the game's own code (`?shot=cover|plant|
harvest|winter&seed=1` stages each scene by playing the real rules forward).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.
