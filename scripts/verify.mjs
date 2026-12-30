// Run after the Cloudflare build. Only local checks, no network requests.
import { readFile, readdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const root = new URL('../dist/', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const pages = (await readdir(root)).filter(name => name.endsWith('.html'));
const site = 'https://everyread.80ezstudio.com';
const html = new Map();
for (const file of pages) {
  const url = file === 'index.html' ? '/' : '/' + file.slice(0, -5);
  html.set(url, await read(file));
}
let localLinks = 0, stores = 0;
for (const [path, text] of html) {
  assert(text.includes('src="/clean-url.js?v='), path + ' does not clean referral tags');
  if (path !== '/404' && path !== '/copyright') {
    for (const code of ['ios-qr.png', 'android-qr.png']) assert(text.includes(code), path + ' missing ' + code);
  }
  for (const [, asset, revision] of text.matchAll(/(?:src|href)="\/?([\w-]+\.(?:css|js))(?:\?v=([a-f0-9]+))?"/g)) {
    const bytes = await readFile(new URL(asset, root));
    assert.equal(revision, createHash('sha256').update(bytes).digest('hex').slice(0, 12), path + ' ' + asset);
  }
  const ids = Array.from(text.matchAll(/\sid="([^"]+)"/g), match => match[1]);
  assert.equal(ids.length, new Set(ids).size, path + ' duplicate ID');
  const storeLinks = new Set();
  for (const [,raw] of text.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)) {
    const url = new URL(raw.replaceAll('&amp;', '&'), site + path);
    if (url.hostname === 'apps.apple.com') {
      assert(url.pathname.endsWith('/id6804274073'));
      storeLinks.add('apple'); stores++;
    }
    if (url.hostname === 'play.google.com') {
      assert.equal(url.searchParams.get('id'), 'com.eightyezstudio.mybookshelf');
      storeLinks.add('google'); stores++;
    }
    if (url.origin !== site) continue;
    localLinks++;
    assert(!/chatgpt/i.test(url.href));
    if (html.has(url.pathname)) {
      if (url.hash) assert(html.get(url.pathname).includes('id="' + url.hash.slice(1) + '"'), url.href);
    } else await access(new URL(url.pathname.slice(1),root));
  }
  assert.equal(storeLinks.size,path === '/copyright' ? 0 : 2,path);
  for (const [,name] of text.matchAll(/data-screen="([^"]+)"/g)) await access(new URL('media/' + name + '.webp',root));
  for (const [,schema] of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(schema);
}
for (const sheet of ['type.css','home.css','styles.css']) {
  for (const [,file] of (await read(sheet)).matchAll(/url\(["']?([\w./-]+)/g)) await access(new URL(file,root));
}
// Regenerate, scan and verify manually before changing these references.
for (const [platform, digest] of [
  ['ios','f3c8660303d50c7a694954a71d11d98cecb7e14a481061f06f2ccfcc32720955'],
  ['android','05f9784905694b9084c6ed69dc2492dbda2d895ca384a340b601829e321b7bd9'],
]) {
  const bytes = await readFile(new URL('media/' + platform + '-qr.png',root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);
}
const clean = await read('clean-url.js');
for (const [path, result] of [
  ['/?utm_source=chatgpt.com','/'],
  ['/?utm_source=chatgpt.com&utm_campaign=clubs#download','/?utm_campaign=clubs#download'],
  ['/help?utm_source=bookmarks','/help?utm_source=bookmarks'],
  ['/book-clubs?utm_source=chatgpt.com&utm_source=clubs','/book-clubs?utm_source=clubs'],
]) {
  const location = {href:site + path};
  const history = {replaceState(state, title, url) {location.href=url;}};
  vm.runInNewContext(clean,{URL,location,history});
  assert.equal(location.href,site+result);
}
console.log('Passed',pages.length,'pages,',stores,'store links,',localLinks,'internal targets, QR image integrity, fonts, CSS, structured data, screenshots and referral handling.');
