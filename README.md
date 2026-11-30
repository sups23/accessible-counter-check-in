# Counter one

A local appointment desk for a public counter with a visitor check-in page, staff queue and public call display. Vue runs from a local asset. PHP stores the queue in SQLite. The demo uses synthetic codes and a publicly selectable staff view. Bind the server to loopback.

## Start

Use PHP 8.1+ with PDO SQLite, Node 20+ and npm. From this directory run

```sh
npm ci
npm run build
php -S 127.0.0.1:8714 -t public
```

Open [the visitor desk](http://127.0.0.1:8714/). Use the **Staff** and **Public display** links to switch views, or open them in separate tabs. A successful API request initializes two synthetic appointments. To start a fresh independent run, set `QUEUE_DB` to a new SQLite path when starting PHP. The default data file is `data/queue.sqlite`.

## Demo a lost confirmation

1. Enter **OAK-714** on the visitor page. Expand **Demo fixtures**, select **Simulate one lost confirmation**, then submit. The server commits the check-in before the client discards the confirmation.
2. Reload the page and submit again. The saved pending code retrieves **A-014**. Keyboard focus moves to the ticket receipt. Staff sees one waiting ticket. **ELM-528** is the second booking.
3. Use **Call** in the staff view. The public display shows the ticket alias. **Mark missed** removes it from the display and **Recall** shows it again. Re-entering the booking code on the visitor page returns its current state.
4. With the public display loaded, interrupt the local server. Its last snapshot stays visible with a stale-data message. Resume the same server and database to refresh. An offline visitor can reopen the previously installed visitor page and retry the pending booking when the connection returns.

Every staff action includes a revision. A delayed request to mark a ticket missed cannot overwrite a subsequent recall even if the ticket has returned to the called state. Public responses contain called ticket aliases only.

## Demo an offline reload

Open the visitor page online on localhost or HTTPS and wait for “This visitor page can reopen offline in this tab.” Service workers require a secure context. Once that message appears:

1. Enable **Simulate one lost confirmation** and submit an unused booking code. The first response is discarded after the server commits the check-in.
2. Stop the local PHP server. Reload the same visitor tab normally. The form and pending code remain available. Retrying while offline shows a connection message and keeps the code pending.
3. Restart PHP with the same database. Submit again. The receipt appears and the staff queue contains one entry for that booking. **Forget pending code** clears a pending request from this tab on a shared device.

The cache holds static HTML, CSS and JavaScript. API replies and booking codes stay out of the service worker cache. Pending codes use session storage for the current tab. Closing the tab or clearing site storage may discard them. First-time offline visits, uncached browsers and staff/display reloads still require connectivity. Run `npm run build` after changing shell assets to publish a new cache revision.

## Verification and evidence

```sh
php tests/queue.php
npm run build && node --test tests/offline.mjs
```

The PHP command passed all ten checks against a fresh in-memory database, including a lost response replay and a delayed missed-call command after recall. Host Chrome verification used the three views above. It exercised keyboard activation, pending-code recovery across reload, receipt focus, call/miss/recall and stale public-display recovery after a page-scoped network interruption. Three worker tests passed for offline navigation, exclusions for live data and scoped cache cleanup. In a separate host Chrome run, the server was stopped, the visitor page reloaded offline, the same pending booking recovered after restart, and a forgotten pending code stayed cleared across reload. The three-minute demo is a target. Cold dependency downloads are outside that target.

## Moderated usability session

Use two fictional appointments and ask a consenting participant to check in using their preferred keyboard or assistive technology. Discard the first reply with the demo control. Ask what they expect to do next, then call, miss and recall their ticket. Record the device/browser/assistive-technology combination, steps completed without help and any unexpected focus or announcement. Ask permission before retaining anonymized observations. Repeat the same task after a specific change. Human screen-reader and usability sessions are pending. No participant feedback has been collected.

See [release scope](PLAN.md) and [technical tasks](implementation.md).
