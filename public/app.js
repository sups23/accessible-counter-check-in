import { createApp, nextTick } from './vue.js';

const chosen = new URLSearchParams(location.search).get('view');
const view = ['staff', 'display'].includes(chosen) ? chosen : 'visitor';

async function request(route, data) {
    const response = await fetch('api.php?view=' + route, data ? {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
    } : {});
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error);
    return payload;
}

createApp({
    data() {
        return {
            view, titles: {visitor: 'Appointment check-in', staff: 'Staff queue', display: 'Now calling'},
            descriptions: {waiting: 'Please wait for your ticket to be called.', called: 'Please go to counter one.',
                missed: 'Your call was missed. Tell the clerk you are here.', served: 'Your visit is complete.'},
            labels: {call: 'Call', miss: 'Mark missed', recall: 'Recall', serve: 'Mark served'},
            actions: {waiting: ['call'], called: ['miss', 'serve'], missed: ['recall'], served: []},
            code: sessionStorage.getItem('pendingBooking') || '', rows: [], status: '', error: '', notice: '',
            offlineReady: false, pending: !!sessionStorage.getItem('pendingBooking'),
            simulate: false, busy: false, readVersion: 0, pendingRead: null, loaded: false, receipt: null, timer: null
        };
    },
    mounted() {
        document.title = this.titles[view] + ' · Counter one';
        if (view === 'visitor' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
                .then(() => { this.offlineReady = true; }).catch(() => { this.offlineReady = false; });
        }
        if (view !== 'visitor') {
            this.refresh();
            this.timer = setInterval(() => this.refresh(), 2500);
        } else if (this.code) {
            this.status = 'A check-in is awaiting confirmation. Submit again to retrieve your ticket.';
        }
    },
    beforeUnmount() {clearInterval(this.timer);},
    methods: {
        forget() {
            sessionStorage.removeItem('pendingBooking');
            this.pending = false;
            this.code = '';
            this.receipt = null;
            this.error = '';
            this.status = 'Booking code cleared from this tab.';
            nextTick(() => document.getElementById('code').focus());
        },
        async submit() {
            if (this.busy) return;
            this.busy = true;
            this.error = '';
            this.status = '';
            this.receipt = null;
            sessionStorage.setItem('pendingBooking', this.code);
            this.pending = true;
            try {
                const result = await request('checkin', {code: this.code});
                // Only discard the reply after the server has committed a real ticket.
                if (this.simulate) {
                    this.simulate = false;
                    throw new TypeError('Lost confirmation');
                }
                this.receipt = result;
                this.pending = false;
                sessionStorage.removeItem('pendingBooking');
                this.status = 'Check-in confirmed.';
                await nextTick();
                this.$refs.receiptBox.focus();
            } catch (err) {
                this.error = err instanceof TypeError ? 'Confirmation unavailable. Retry with the same booking code to retrieve your ticket.' : err.message;
            } finally {this.busy = false;}
        },
        async refresh() {
            if (this.busy || this.pendingRead === this.readVersion) return;
            const version = this.readVersion;
            this.pendingRead = version;
            try {
                const rows = await request(view);
                if (version !== this.readVersion) return;
                this.rows = rows;
                this.loaded = true;
                this.status = '';
            } catch {
                if (version !== this.readVersion) return;
                this.status = this.loaded ? 'Connection interrupted. Showing the last available queue.' : 'Waiting for a connection to the queue.';
            } finally {
                if (this.pendingRead === version) this.pendingRead = null;
            }
        },
        async change(row, action) {
            if (this.busy) return;
            this.busy = true;
            this.error = '';
            try {
                ++this.readVersion;
                await request('transition', {ticket: row.ticket, state: row.state, revision: row.revision, action});
                this.notice = this.labels[action] + ' completed for ' + row.ticket + '.';
            } catch (err) {
                this.error = err instanceof TypeError ? 'Connection interrupted. Review the refreshed ticket before retrying.' : err.message;
            } finally {
                this.busy = false;
                await this.refresh();
                // The action button can disappear after a transition. Return focus to a stable queue control.
                await nextTick();
                document.querySelector('main > button')?.focus();
            }
        }
    }
}).mount('#main');
