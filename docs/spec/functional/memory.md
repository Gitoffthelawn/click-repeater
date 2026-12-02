# MEMORY USAGE

## GOAL

- Store only the data required by the functional and UI capabilities
- Protect memory efficiency and privacy

## STORED DATA

### Persistent

- Saved clicks and settings: name, repeat count, steps, and display mode
- Composite scenarios: name, full run count and ordered independent copies of simple scenarios and pauses

### Temporary (for the session)

- Active recording state: whether recording is active, the tab where it is active, and the steps collected so far
- Active execution state: whether execution is active, which clicks are running, completed step count, and remaining step count
- Composite execution also retains the current full run, item index and a run token unique to that item in that full run, so navigation resumes at the saved position
- Result of the latest execution: completed successfully, stopped, or failed. Stored until the popup is opened for the first time, then deleted

## DELETED DATA

- Deleting an entry removes all of its data
- Recording session data is removed when recording ends
- Execution session data is removed when execution ends
- Obsolete settings from previous extension versions are removed automatically
