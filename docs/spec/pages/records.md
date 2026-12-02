# CLICKS PAGE

- Contains:
   - "RECORD" button
   - A vertical list of existing click cards below it

## Each entry

- Displayed in one inline row
- Left-aligned:
   - Drag handle, used for reordering as described in [Sorting](../functional/sorting.md)
   - Lucide play icon, which starts execution mode
   - Name as non-editable text when collapsed; a labeled editable Name field in the same position when expanded
- Repeat and Speed appear below the header only when expanded, as described in the [Manage menu](/docs/spec/ui/manage-menu.md)
- Right-aligned:
   - "Manage" button (Lucide `ellipsis-vertical`), which opens the [Manage menu](../ui/manage-menu.md)
   - Has a tooltip as described in [Interface - Tooltips](../ui/common.md#tooltips)
- No mode or visibility indicator icons are shown inline in the row; the current mode and visibility are only shown inside the Manage menu

- Every newly recorded scenario opens for editing and receives the creation light sweep

- Standalone simple scenarios do not offer Duplicate; duplication is available for composite scenarios and their nested simple scenarios
