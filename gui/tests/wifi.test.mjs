import {test} from 'node:test';
import assert from 'node:assert/strict';
import {networkNames} from '../electron/main/wifi.ts';

test('duplicate radios become one entry; case, spaces and Unicode are not changed',()=>{
 const data = 'Casa\r\nCasa\r\ncasa\r\n Cafe \r\n家 24\r\nHome:1\r\n';
 assert.deepEqual(new Set(networkNames(data,false)),new Set(['Casa','casa',' Cafe ','家 24','Home:1']));
});
test('nmcli escapes are decoded only on Linux',()=>{
 const linux=String.raw`room\:one\\work`;
 assert.deepEqual(networkNames(linux,true),['room:one\\work']);
 assert.deepEqual(networkNames(linux,false),[linux]);
});
test('empty, unusable and oversize byte strings cannot become networks',()=>{
 assert.deepEqual(networkNames(['','  ','\t','x\0y','\uFFFD','家'.repeat(11),'a'.repeat(32),'b'.repeat(33)].join('\n'),false),['a'.repeat(32)]);
 assert.deepEqual(networkNames('',true),[]);
});
