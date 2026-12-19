// Mine Build Defeat's built-in guide. No sign-in, API key, or network requests.
const words = input => String(input ?? '').toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
const findRecipe = (recipes, name) => recipes.find(r => words(r.result) === words(name));
const recipeFor = (recipes, query) => recipes.find(r => new RegExp(`\\b${words(r.result)}\\b`).test(query));
const ingredientText = recipe => recipe.ingredients.map((item,i) => `${recipe.amounts[i]} ${item}`).join(' + ');
const builds = ['house', 'castle', 'village', 'tv'];

export function guideQuestion(input) {
    const value = String(input ?? '').trim();
    if (value.startsWith('/')) return false;
    const q = words(value);
    return /^(?:how|can|could|what|where|why|when|please|show me|tell me)\b/.test(q)
        || /^help (?:with|me)\b/.test(q)
        || /^(?:build|give|make) (?:me|myself)\b/.test(q);
}

export function guideAnswer(input, recipes = []) {
    const q = words(input);
    if (!q) return '';
    if (/\b(?:craft|make|recipe|ingredients)\b/.test(q) && !/\b(?:castle|house|village|tv|day|night|rain)\b/.test(q)) {
        if (/\bsteel\b/.test(q)) return 'Steel: 3 Stone makes 1 Steel. Type craft steel in this console, or press C while playing.';
        const recipe = recipeFor(recipes, q);
        if (recipe) return `${recipe.result}: ${ingredientText(recipe)}. With the ingredients in your inventory, type craft ${recipe.result.toLowerCase()}.`;
        return 'Ask “How do I craft Steel?” or name an item like Stone Pickaxe, Iron Sword, Campfire, or Anvil. Type recipes to see the full list.';
    }
    if (/\b(?:quest|lost beacon|explorer|watchtower|cavern)\b/.test(q)) {
        if (/\bwatchtower\b/.test(q)) return 'The Ancient Watchtower is near X -27, Z 25. Press F or tap Interact near the landmark.';
        if (/\bcavern\b/.test(q)) return 'The Crystal Cavern is near X 22, Z -23. Press F or tap Interact when you get close.';
        return 'Start the Lost Beacon quest at the Explorer’s Camp near X -25, Z -9. Press F or tap Interact, then follow the quest marker.';
    }
    if (/\b(?:farm|carrots?|willow)\b/.test(q)) return 'Willow Farmstead is near X 24, Z 0. Try the carrot beds at X 24, Z -3. Press F or tap Interact near the crops.';
    if (/\b(?:tv|television|youtube)\b/.test(q)) {
        if (/\b(?:build|place|make)\b/.test(q)) return 'Type build tv to place a TV on nearby ground. Type tv home near it to open the player.';
        return 'Build a TV with build tv. Near it, type tv youtube followed by a YouTube link or video ID. The video must allow embedding.';
    }
    if (/\b(?:build|make|place|raise|castle|house|village|shelter)\b/.test(q)) {
        const structure = builds.find(name => new RegExp(`\\b${name}s?\\b`).test(q)) ?? (/\bshelter\b/.test(q) ? 'house' : '');
        if (structure) return `Type build ${structure} and press Enter. Pick a clear space first; the structure builds where you’re facing.`;
        return 'For a ready-made structure, type build house, build castle, build village, or build tv.';
    }
    if (/\b(?:give|get|collect|synthesize)\b/.test(q)) {
        const items = ['diamond', 'stone', 'wood', 'dirt', 'steel', 'cores', 'carrot', 'coal', 'iron ingot', 'gold ingot', 'apple'];
        const item = items.find(name => new RegExp(`\\b${name}s?\\b`).test(q));
        if (item) {
            const amount = Math.max(1, Math.min(64, Number(q.match(/\b\d+\b/)?.[0] ?? 1)));
            return `Type give ${item} ${amount}, then check your inventory.`;
        }
        return 'Type give <item> [amount]. For example, give diamond 10 adds 10 Diamonds.';
    }
    if (/\b(?:health|heal|hurt|hp)\b/.test(q)) return 'Type heal in the Agent Console to restore health.';
    if (/\b(?:fly|flying)\b/.test(q)) return 'Type start fly to fly and end fly to return to the ground.';
    if (/\b(?:survival|creative|mode)\b/.test(q)) return 'Type mode creative or mode survival to switch modes in this world.';
    if (/\b(?:weather|rain|storm|clear skies)\b/.test(q)) {
        const kind = /\bstorm\b/.test(q) ? 'storm' : /\b(?:stop|clear|sunny)\b/.test(q) ? 'clear' : /\brain\b/.test(q) ? 'rain' : '';
        return kind ? `Type weather ${kind} to set the weather.` : 'Type weather clear, weather rain, or weather storm.';
    }
    if (/\b(?:time|day|night|morning|dark)\b/.test(q)) {
        if (/\bnight\b/.test(q) && !/\b(?:stop|end|skip)\b/.test(q)) return 'Type time night to make it night.';
        if (/\b(?:day|morning|night)\b/.test(q)) return 'Type time day to bring daylight back.';
        return 'Type whats the time to check the time of day. Use time day or time night to change it.';
    }
    if (/\b(?:move|jump|controls|mine|break|drop|inventory|place)\b/.test(q)) {
        if (/\b(?:inventory|drop)\b/.test(q)) return 'Press W or tap the bag button to open your items. Press Q to drop the item you have selected.';
        return 'Move with arrow keys or touch controls. Space jumps. On a computer, click to mine and right-click to place the selected block.';
    }
    if (/^(?:hi|hello|hey)\b/.test(q)) return 'Hi, Captain! Ask me about crafting, building, or the Lost Beacon. Type help to see game commands.';
    return 'I’m the built-in game guide. Try “How do I build a castle?”, “How do I craft Steel?”, or “Where is the Explorer’s Camp?” Type help for commands.';
}

export function listRecipes(recipes) {
    return ['Steel: 3 Stone', ...recipes.map(r => `${r.result}: ${ingredientText(r)}`)].join('\n');
}

export function craftWithGuide(state, name) {
    const steel = words(name) === 'steel';
    const recipe = steel ? { result:'Steel', ingredients:['Stone'], amounts:[3] } : findRecipe(state.recipes, name);
    if (!recipe) return 'Type recipes to see what you can craft, then use craft <item>.';
    const materials = recipe.ingredients.map(ingredient => state.inventory.find(inv => words(inv.name) === words(ingredient)));
    if (materials.some((item,i) => !item || item.count < recipe.amounts[i])) {
        return `To craft ${recipe.result}, you need ${ingredientText(recipe)}.`;
    }
    if (steel) state.craft('Steel');
    else if (!state.combineItems(...materials)) return `Could not craft ${recipe.result}. Check your inventory.`;
    return `Crafted 1 ${recipe.result}.`;
}
