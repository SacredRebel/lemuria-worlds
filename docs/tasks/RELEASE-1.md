# duet-release-1: Paul said yes, the architect publishes

Paul's answer to "Should the first release of Lemuria Worlds go live now?" on 1 January 2027, 12:19 PT: "Go live". It covers the two commits below and
nothing after them. At that moment `main` stood at 6644782 (map 1811c89), both are in the release.

The Sanctuary as a Lemurian city and home of the whole game, one way of moving in every world and on the Black Mountain map, the practice
moves, talking faces, one menu. Nothing in it is one of Mark's drafts. State and numbers: [PIPELINE.md](PIPELINE.md), stations 1 and 2.

| | lemuria-worlds | black-mountain-spatial |
|---|---|---|
| Tag of the shared state it was made from | `duet-release-1` | `duet-release-1` |
| Commit the tag belongs on | `16640fd` | `435608a` |
| Branch to publish from | `duet/S2-release-free` | `duet/S2-release-free` |
| Its commit, all green on GitHub | `c2dc006` | `d6c6525` |
| Way back | `duet/before-M2`, made from `main` just before | the same |

The tags are not on GitHub yet: the computer that prepared this may push branches, but no tags. One line in each repository sets them:

```
git fetch origin duet/game && git tag duet-release-1 16640fd && git push origin duet-release-1   # lemuria-worlds
git fetch origin duet/game && git tag duet-release-1 435608a && git push origin duet-release-1   # black-mountain-spatial
```

## It goes out with the free movements only
`main` is public. The walk, run and jumps Paul chose (Ubisoft) may not be passed on in changed form, and Mixamo's files may not be handed
out as files, so they do not come onto `main` until Paul decides about them separately. `docs/MOVES-SOURCES.md` has the whole picture.
`duet/S2-release-free` is made from the tag by `app/scripts/release-moves.mjs`: the same names, every unit test passes. Both sets can be
compared on the practice pages of `duet/game`: `/avatar?course`, button or key M.

## What its last rounds found
- A woman's hands hung 16 cm under a ledge, the hands of the cartwheel went 14 cm into the floor (both only in the free set). Now 3 and 1 cm.
- Meditation in the city's menu asked for a move that does not exist. Now one sits down and meditates; a test holds it.
- On the map two door checks ran out of time on a slow machine; the doors were right, the checks look by the clock now.

## Steps after the yes
The architect puts it on `main`, publishes the map and looks at the live sites. The Celestial Kingdom and The Lost Star Calendar are on `main` before it.

1. Look at `main` of both repositories again. Whatever came since is joined into `duet/game` first, and the round runs once more.
2. `duet/before-M2` from `main` in both repositories.
3. Worlds first: one new commit on `main` with the tree of the release branch (`git commit-tree`, one parent: `main`), so that the history
   of the bound files does not come along.
4. Wait for the live site, then look: start, city, one door, Living Earth, Black Mountain and back, on PC and phone size.
5. Then the map, the same way. Look at its own address and at the one inside Worlds.
6. If something is wrong: a commit with the tree of `duet/before-M2` brings the old state back, the map first.

## How much has to be loaded
Measured in the build, small files packed as the site sends them; what is loaded once stays in the browser.

| First visit | Phone | PC |
|---|---|---|
| The city (home) | 5.4 MB | 6.5 MB |
| Living Earth after it | at most 5.7 MB | at most 5.7 MB |
| The Celestial Kingdom | 10.6 MB | 9.5 MB |
| The Lost Star Calendar | 21 MB | 32 MB |

Whoever publishes fetches about 11 MB for lemuria-worlds as one commit on top of a `main` that holds the two worlds, and 0.3 MB for the map.
No assets, no models and no packages are needed on that computer: the live build makes them.

## Not tried yet
A real phone and a graphics chip. Everything was measured on a computer without a graphics card.
