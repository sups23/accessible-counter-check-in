# Technical tasks

## 1. Persist appointment and queue state

- Seed two synthetic booking codes and stable public aliases in a local SQLite file outside the document root. A fresh file must start with two pending bookings.
- Implement check-in as one atomic conditional update from booked to waiting. Replays return the ticket and current state, including after a clerk has called it. Reject unknown codes with an actionable message.
- Expose staff and public reads separately. The public projection includes called aliases only. Each action has one allowed source and destination; check the monotonic revision as well as the expected state so an old missed-call request cannot undo a recall. Stale or repeated transitions return conflict and leave the queue unchanged.
- Verify by issuing duplicate check-ins, moving through call/miss/recall and inspecting the public projection before and after each change.

## 2. Provide three accessible views

- Mount Vue locally. Use real links for navigation and real forms and buttons for commands. Label the booking code, focus the receipt after success, and use persistent live regions for errors and updates.
- Keep pending input in session storage across page reloads. Include a one-shot lost-response demonstration after a committed request. Preserve retry context, tell visitors what to do next and remove the pending code on acknowledgement.
- Refresh queue and display without moving keyboard focus. Label stale display data on read failures, retain the previous list, and handle recovery on the next successful read.

## 3. Collect verification and usability evidence

- Test the database transitions and duplicate submissions against an isolated temporary file. Document the local start command, exact fixture codes and demonstration order.
- Follow the README flow by keyboard. In a separate session invite a consenting participant to submit, retry and locate their call using their preferred assistive technology. Record task completion, confusion, device/AT and consented anonymous observations; link each change to its observation. Leave findings empty until collected.

## Commenting

Place a short comment beside the conditional update to explain which retry or race it handles. Explain the boundary between the committed response and the lost-response simulation. Name the user-visible invariant when a test covers a regression. Use descriptive controls and function names for routine operations. Record acceptance evidence and remaining limitations in the README.

## 4. Reload a pending visitor check-in offline

- Build a versioned worker alongside the local Vue bundle. Cache only the generic HTML, CSS and JavaScript. A changed shell or worker must produce a new cache version. Clean up only obsolete entries owned by this deployment.
- Serve an offline visitor navigation from this shell after its first successful installation. Let staff/display navigations, live queue reads and all commands continue to the server. Keep the booking code in tab-scoped session storage until confirmation or explicit clearing.
- In host Chrome install the worker, lose a committed response, stop the isolated server, reload the visitor page, and verify that the pending code survives without claiming a ticket. Restart and retry. Assert one waiting ticket. Clear locally retained input on the shared-device path.
