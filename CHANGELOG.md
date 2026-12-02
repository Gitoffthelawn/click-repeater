# RELEASE LIST

Regular SemVer logic. Review the [release requirements](RELEASE.md).

## RELEASES

### Unreleased
- Improve tooltip visibility and add arrows pointing to their controls
- Clarify composite summaries, list captions and the settings label in every language
- Open and highlight newly created or copied scenarios, collapsing the source when duplicating
- Cap an extra digit in repeat fields at 999
- Repeat entire composite scenarios from 1 to 999 times, including every nested scenario and pause
- Duplicate composite scenarios with independent copies of all nested items and settings
- Edit scenario names directly in expanded card headers
- Show step totals, repeat counts and estimated durations in scenario cards in every interface language
- Limit repeat input to 999 while editing

### 1.7.2
- Fixed recording a new step in a composite scenario while another step is expanded. Pending edits are saved before recording starts.
- Existing scenario picker now includes simple scenarios from the current composite and removes fully duplicate choices.

### 1.7.1
- Renamed the About statistics section to Personal statistics and clarified in every language that it counts successfully completed scenario runs.

### 1.7.0
- Added composite scenarios for running simple scenarios and pauses in sequence
- The popup reopens on the last selected page
- Repeat count fields show increment and decrement arrows on hover or focus
- Clicking the Speed label activates the speed control
- Expanded scenario cards glow around their outline, and the same highlight marks the scenario being played

### 1.6.0
- Replaced Record with Stop during playback and added Stop to the active scenario card
- Marked other scenario start buttons unavailable during playback
- Highlighted the active scenario card during playback
- Replaced the scenario name in the running status with remaining/total repeats and elapsed time
- Suppressed tooltips on disabled run buttons during playback

### 1.5.0
- Added a Recommend page with direct Chrome and Firefox store actions to open, copy, or share the extension link.
- Added Recommend as the last item in the extension panel and toolbar context menus.
- Removed the hidden shortcut launch and default scenario data.
- Fixed navigation-menu tooltips so they appear beside their icons.

### 1.4.1
- Made popup tooltips compact and readable across languages, with balanced wrapping and stable positioning when their text changes.

### 1.4.0
- Restored animated toolbar badge colors in Chrome and Firefox.
- Raised the minimum supported Firefox version to 140 because `data_collection_permissions` is supported from Firefox 140 (released June 24, 2025).

### 1.3.0
- Added 1.5× scenario execution speed between 1× and 2×
- Scenario names are edited and saved directly in the Manage menu; new recordings select the name for immediate typing
- Compacted the Manage menu: name, then repeat and speed side by side; secondary actions are icon-only buttons with tooltips
- Tooltips stay fully visible within the popup viewport
- Check mode starts from Manage as “View on screen without running” and closes the popup

### 1.2.15
- Replaced the scenario edit window with a Manage menu under each list entry (speed, rename, look without run, action list, visibility, mode, delete)
- Scenario rows are compact: play, repeat count, name, and Manage; mode and visibility icons and the favorite star are no longer shown in the row
- Recording saves immediately with a default name; a short confirmation animation highlights the new entry
- Rename and Action list open as small dedicated modals
- Check mode starts from Manage as “Look without run” and closes the popup
- Favorite/default control is temporarily hidden in the UI; shortcut default data is preserved

### 1.2.14
- Asks for page access only when you start the extension, instead of all websites and tabs upfront
- Recording, check, and execution stop when you navigate to a different site; navigation within the same site continues
- Removed the Shortcuts page and public hotkey documentation; shortcuts remain available as a hidden capability

### 1.2.13
- Prepared Chrome Web Store upload release

### 1.2.11
- Reduced expected popup fallback logs from warning level to debug level

### 1.2.10
- Hardened popup click-list and i18n HTML rendering against unsafe `innerHTML` (DOM API / allowlisted markup)

### 1.2.9
- Aligned Step mode and Visible / Stealth explanation copy across locales with the English meaning

### 1.2.8
- Centralized content-script injection files and added an extension structure consistency check

### 1.2.7
- Welcome pin hint is positioned from the viewport edge (no fixed inset)

### 1.2.6
- Refactored background to a single modular entry (`app/background/main.js`) for Chrome MV3 and Firefox 121+
- Goal: one complete background load path instead of a short `background.scripts` list plus a longer `sw.js` `importScripts` list
- Fixes Firefox loading a thinner background than Chrome (Welcome, context menu, and related modules were missing from `background.scripts`)
- Declares Firefox minimum version 121.0 to match the service worker + scripts fallback model

### 1.2.5
- Widened Welcome and tightened About copy for small screens

### 1.2.4
- Updated the Welcome page to match About

### 1.2.3
- Refined the About page layout

### 1.2.2
- Delayed Stop button appearance on scenario start to avoid a brief red flash

### 1.2.1
- Refined activity statistics in About

### 1.2.0
- Added optional feedback survey and activity statistics in About

### 1.1.4
- Check mode: visualisation without executing

### 1.1.3
- Add scenario-specific speed setting
- Improve sound setting preview
- Use medium sound volume by default
- Add sound volume levels
- Adjust scenario list indicators
- Keep default clicks in manual order

### 1.1.2
- Added compact step display for recorded keyboard input
- Added detailed step view toggle
- Improved keyboard shortcut display

### 1.1.1
- Added keyboard sound effects
- Renamed Click sound setting to Sound effects

### 1.1.0
- Added recording and playback of keyboard input

### 1.0.7
- Improved execution speed timing calculation

### 1.0.6
- Fixed recording on pages that were already open when the extension was installed

### 1.0.5
- Click sound
- Additional delete button in record card
- RTL menu will be on the left side too
- Execution speeds updated to 0.5×, 1×, 4×, and 10×
- Added a high-speed 10× execution mode
- Execution speed now controls the complete playback pace
- Smoother and more consistent cursor movement
- Improved cursor animation at high execution speeds
- Improved movement trajectory calculation for short and long distances
- Improved click reliability for dynamic and hover-sensitive page elements

### 1.0.4
- Improved click visualization

### 1.0.3
- Rebranded from Macros Repeater to Click Repeater
- Cursor tracker restyled to brand colors with improved UX
- Reduced click offset radius for more precise targeting
- Manifest cleanup: removed redundant background script list
- Localized extension description in manifest for all 7 supported languages

### 1.0.2
- Rounded corners on extension icon

### 1.0.1
- AMO compliance: added Firefox add-on ID and data collection permissions declaration to manifest

### 1.0.0
- Record click sequences on web pages
- Run clicks in Position or Element mode
- Visible and Stealth execution
- Repeat up to 999 times
- Four execution speed settings
- Set one as default and launch it with a shortcut
- Edit, delete, and reorder saved clicks
- Light and dark themes
- Themes
- Settings
