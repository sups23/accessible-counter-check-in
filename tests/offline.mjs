import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';

const scope = 'http://localhost:8714/counter/';
const code = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');

function worker() {
    const listeners = {};
    const stored = new Set();
    const removed = [];
    let active;
    const cache = {
        async addAll(requests) { for (const request of requests) stored.add(request.url); },
        async match(url) { return stored.has(url) ? url : undefined; }
    };
    vm.runInNewContext(code, {
        URL, Request,
        self: {registration: {scope}, clients: {claim() {}}, addEventListener(type, fn) {listeners[type] = fn;}},
        caches: {
            async open(key) {active = key; return cache;},
            async keys() {return [active, 'counter-check-in:' + scope + ':old', 'another-app'];},
            async delete(key) {removed.push(key);}
        },
        fetch() {throw Error('network unavailable');}
    });
    function dispatch(type, request) {
        let result;
        const capture = promise => {result = promise;};
        listeners[type]({request, waitUntil: capture, respondWith: capture});
        return result;
    }
    return {stored, removed, dispatch};
}

test('offline reload serves the visitor shell and its bundled assets', async () => {
    const {stored, dispatch} = worker();
    await dispatch('install');
    assert.deepEqual([...stored].map(url => new URL(url).pathname.split('/').pop()).sort(),
        ['app.js','index.html','style.css','vue.js']);
    for (const visit of ['', '?view=visitor','index.html']) {
        assert.equal(await dispatch('fetch', {method:'GET', mode:'navigate', url:scope + visit}), scope + 'index.html');
    }
    assert.equal(await dispatch('fetch', {method:'GET',mode:'cors',url:scope+'vue.js'}), scope+'vue.js');
});

test('worker leaves queue data, staff views and other origins on the network', () => {
    const {dispatch} = worker();
    for (const [method,path,mode] of [
        ['POST','api.php?view=checkin','cors'], ['GET','api.php?view=staff','cors'],
        ['GET','?view=staff','navigate'], ['GET','?view=display','navigate'],
        ['GET','http://example.invalid/app.js','cors']
    ]) assert.equal(dispatch('fetch', {method, mode, url:new URL(path,scope).href}), undefined);
});

test('activation cleans only obsolete releases for this application scope', async () => {
    const {removed, dispatch} = worker();
    await dispatch('install');
    await dispatch('activate');
    assert.deepEqual(removed, ['counter-check-in:' + scope + ':old']);
});
