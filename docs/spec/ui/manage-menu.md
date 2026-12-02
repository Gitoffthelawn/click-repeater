# MANAGE MENU

- Opened from the "Manage" button (Lucide `ellipsis-vertical`) on a scenario entry, described in [Records page](../pages/records.md)
- Expands as an additional panel directly below that entry's row, inside the same list item, pushing subsequent entries down
   - It is not a floating overlay: it never covers other entries and is never positioned away from the entry it belongs to
   - Its width always matches the row above it; it never extends past the popup's left or right edge
- Only one entry's panel can be open at a time; opening the panel on another entry, or on the same entry's button again, collapses any panel that is already open
- The panel collapses on: choosing an action that doesn't keep it open, clicking outside the card, Esc, and when the popup's active state changes (recording, check, or execution starting)

---

## Contents

1. "Name" field in the card header
   - Replaces the non-editable name in the same position while the card is expanded
   - Has a localized visible label and title
   - Every valid typed change is saved; empty names restore the last valid name
   - Opening an existing scenario does not focus this field
   - Opening a newly recorded scenario focuses this field and selects its name
2. Two columns below the header, one field each
   1. Left: "Repeat" control
   2. Right: "Speed" control
3. Compact icon row under the two fields
   - Secondary actions are icon-only buttons (Lucide), inline, one shared style
   - Left group, left to right:
      1. "View on screen without running" (`waypoints`)
      2. "Action list" (`list-ordered`)
      3. Visible / Stealth toggle (`eye` when visible, `eye-off` when stealth)
      4. Position / Element toggle (`locate` for position, `search-code` for element)
      5. Duplicate (`copy`), only for simple scenarios nested inside a composite
   - Duplicate creates an independent copy immediately below the original and prefixes the copied name with `↳ `. The original collapses; the copy opens, scrolls into view and receives the same light sweep as a new recording
   - Right edge: "Delete" (`trash-2`), red
   - Every compact button has a standard black tooltip with localized text (existing strings: view on screen without running, action list, visible/stealth, position/element, delete / sure? click again to delete)
   - "View on screen without running" starts check mode for this entry, as described in [Check mode](../functional/mode-check.md)
   - "Action list" opens the [Action list](../functional/action-list.md) modal
   - Visible / Stealth and Position / Element:
      - If the matching explanation modal is not skipped in settings, a click opens that modal and the change is made there
      - If the explanation is skipped, a click toggles the setting immediately
   - "Delete":
      - First click arms the button (tooltip and accessible name become "Sure? Click again to delete", red armed look)
      - A second click while armed deletes the entry
      - Moving focus/hover away from the button while armed reverts it to "Delete"

4. A compact summary paragraph shows total executed steps including repeats, configured repeats and estimated duration in minutes:seconds
   - Simple scenarios do not contain nested scenarios, so their summary omits a nested scenario count
   - Duration uses the playback estimate and selected speed; it is not a guaranteed completion time
   - Totals update when settings change; minutes may exceed two digits

### Field details

- Clicking a field label focuses its control. Clicking Speed opens its options where the browser supports it
- Repeat accepts integers from 1 through 999. Adding a digit that would make the number exceed three digits sets it to 999, including pasting a larger integer. Invalid characters leave the previous valid value intact. Temporary empty input is allowed while editing and becomes 1 on leaving the field. This limit does not apply to pause duration
- Hovering or focusing the Repeat field shows its localized label and the permitted range `1–999`
- Numeric Repeat fields show increment and decrement arrows on hovering the field group, including its label, or when the group contains focus. The number stays in place
- "Speed" control:
   - Same values and default as described in [Speed](../functional/speed.md)
- Visible / Stealth:
   - Two options, same behavior and defaults as described in [Visualisation](../functional/visualisation.md)
- Position / Element:
   - Two options, same behavior and defaults as described in [Actions](../functional/actions.md)

---

## Sizing

- Controls remain on one line; summary text wraps within the card
- The panel's width is the row's width; items lay out within it and never force horizontal scrolling
- The panel never scrolls, in either direction
