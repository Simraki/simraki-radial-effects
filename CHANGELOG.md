# Changelog

## 3.1.0 - 2026-12-23

- Tooltip: long descriptions are limited in height. Keep hovering the icon until the ring in the corner fills up and the tooltip locks, then move the pointer into it to scroll
- Tooltip: show what a click on the icon does
- Fix: PF2e, WFRP4e: tooltip and click could target a different effect than the icon shows
- Icons are now matched to effects by image as well, so a mismatch in other systems no longer targets a different-looking effect
- Fix: tooltips and clicks worked on tokens the user can't see (e.g. invisible tokens)
- Fix: icons blocked left clicks even when there was no click action to perform
- Fix: icon size was reset when the token was refreshed
- Fix: tooltip could get stuck after the pointer left the icon
- Fix: tooltip could go off-screen when first shown
- Fix: the canvas cursor was reset while moving the pointer outside of icons
- Fix: tokens of size 1.5 and 2.5 got icons meant for size 4+
- Fix: orbit was off-center on non-square tokens and hexagonal grids
- Fix: icons far from the token didn't react to hover and clicks
- Fix: Status Icon Counters: effect duration was hidden when the counter was visible
- Icon size now follows the interface scale from the Foundry settings

## 3.0.0 - 2026-10-25

- Foundry VTT v13 is no longer supported
- Fix: click on an icon ignored the 'Require Alt Key' setting
- Fix: the effect source and duration are now escaped
- Fix: deleting an effect transferred from an item through its icon is refused (it would delete it from the item)

## 2.1.0 - 2026-09-20

- Add support for [Status Icon Counters](https://foundryvtt.com/packages/statuscounter)

## 2.0.0 - 2026-06-16

- Remove system (D&D 5e) requirements. Tested module on dnd5e, swade, wfrp4e

## 1.0.0 - 2026-05-26

- Initial release
