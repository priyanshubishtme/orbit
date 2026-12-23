# Orbit decisions

Orbit is the name of the website, desktop and browser Linux environment. The launcher opens one set of windows on one desktop. There is no nested desktop or edition switch.

The public repository contains the active product, its guest build recipe, 90 lessons, tests and three browser tools. The historical private repository, launchers, deployment services and migration archive are retained separately. Their Git history was never imported here.

## Continuity

The guest hostname is orbit and exported files are named orbit.json. The version 1 backup format stays compatible. The two original internal browser storage identifiers remain unchanged so a returning user can access existing files and progress on the same origin. Moving to another host, protocol or port requires an export and restore.

## Runtime

The 32-bit Alpine guest uses one serial connection for the interactive shell and one for file operations and course checks. Both run as the student user. Only regular files in the student home are backed up. Settings and progress are per browser profile. Network exercises use loopback.

## Development

AGENTS.md records the request for commits about every 500 lines of new or modified code, with smaller milestone commits and a final commit for unfinished increments.
