# Appointment check-in at a public counter

## User and release

A visitor enters the booking code on their appointment slip. A clerk calls the resulting ticket, marks a missed call and recalls it when the visitor returns. A public screen shows called tickets by alias only. A single counter with synthetic appointments keeps the demo small enough to run locally.

The failure to demonstrate is a lost check-in response. The server has issued a ticket, but the visitor sees a connection error. Retrying the same booking must return the original ticket and reflect its current state. The visitor should know which step to take without relying on color or a mouse.

## Architecture and milestones

1. Build an SQLite queue behind PHP JSON endpoints. The booking identity uniquely determines the issued ticket. Apply staff state transitions with an expected-state predicate to handle stale controls.
2. Build three Vue views with native form controls, visible focus, explicit labels and text announcements. A loaded visitor page retains an unsent code in session storage until acknowledgement. Staff retry reads after reconnecting and the display labels stale information during interruptions.
3. Verify API invariants and exercise the keyboard flow. Record assistive-technology observations and usability changes only after testing with a participant who consents.

## Acceptance and demo

From a loaded visitor page submit the synthetic appointment with the lost-response simulation enabled, retry, then compare ticket identities and staff queue length. Call, miss and recall that ticket. Its alias appears only while called on the public screen. Aim for under three minutes once the server is ready. The local staff route is a demo operator console. A deployed service would need staff authentication and booking-code rate limits. A human screen-reader session and feedback remain separate release evidence.

## Offline visitor release

After an initial online visit the visitor shell can reopen without the counter server. A retained pending code lets the visitor resume the same booking after connectivity returns. Only the server may confirm a ticket. The browser caches static assets and provides a way to forget the pending code on a shared terminal.
