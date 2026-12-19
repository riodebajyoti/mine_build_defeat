import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { guideAnswer, guideQuestion, listRecipes, craftWithGuide } from '../src/services/openai.js';

const recipes = [{ result:'Stone Pickaxe', ingredients:['Wood','Stone'], amounts:[2,3] }];
test('answers natural questions, without recognizing real commands as questions', () => {
    assert.ok(guideQuestion('How do I build a castle?'));
    assert.ok(guideQuestion('build me a castle'));
    assert.equal(guideQuestion('build castle'), false);
    assert.equal(guideQuestion('/give Diamond 10'), false);
    assert.match(guideAnswer('How do I build a castle?', recipes), /build castle/);
    assert.match(guideAnswer('How do I get 10 diamonds?', recipes), /give diamond 10/);
    assert.match(guideAnswer('What was the latest world record?', recipes), /built-in game guide/);
});

test('guide reads crafting ingredients from the live recipe list', () => {
    assert.match(guideAnswer('How do I craft a Stone Pickaxe?', recipes), /2 Wood \+ 3 Stone/);
    assert.match(listRecipes(recipes), /3 Stone/);
    assert.match(guideAnswer('How do I craft Steel?', recipes), /craft steel/);
});

test('craft command checks materials and uses the game’s actual crafting handlers', () => {
    let made = 0;
    const state = { recipes, inventory:[{name:'Wood',count:2},{name:'Stone',count:2}],
        combineItems(a,b) { assert.equal(a.name,'Wood'); assert.equal(b.name,'Stone'); a.count-=2; b.count-=3; made++; return true; },
        craft(name) { assert.equal(name,'Steel'); this.inventory[1].count-=3; made++; }
    };
    assert.match(craftWithGuide(state,'Stone Pickaxe'), /need/);
    assert.equal(made, 0);
    state.inventory[1].count = 6;
    assert.equal(craftWithGuide(state,'Stone Pickaxe'), 'Crafted 1 Stone Pickaxe.');
    assert.equal(craftWithGuide(state,'Steel'), 'Crafted 1 Steel.');
    assert.equal(made, 2);
    assert.equal(state.inventory[1].count, 0);
});

test('the built-in guide contains no network call or sign-in flow', async () => {
    const html = await readFile(new URL('../game.html', import.meta.url), 'utf8');
    const code = await readFile(new URL('../src/services/openai.js', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /type="password"|ChatGPT Settings/);
    assert.doesNotMatch(code, /fetch\(|api\.openai|localStorage|XMLHttpRequest|VITE_OPENAI_API_KEY/);
    assert.match(guideAnswer('Where is the Explorer’s Camp?'), /X -25, Z -9/);
});
