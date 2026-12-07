"""Web-sized art for the prototypes. Run: uv run --with pillow python packages/web/tools/art.py"""
import os, glob, base64, io, json, re, shutil
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))); A = R + '/assets/'; O = R + '/packages/web/art/'
norm = lambda n: re.sub(r'[^a-z0-9]+', '_', n.lower().replace('с', 'c')).strip('_')
# WebP at quality 75 with the slowest, smallest encoding (method 6): a third smaller than quality 80 at the default method, with no difference to see.
WEBP = {'quality': 75, 'method': 6}
def put(src, dst, w):
    im = Image.open(src).convert('RGBA'); im.thumbnail((w, w * 2)); os.makedirs(os.path.dirname(O + dst), exist_ok=True); im.save(O + dst + '.webp', **WEBP)
for d, name, w in [('Agents', 'agent', 260), ('Buildings', 'building', 300), ('Founding Fathers', 'father', 220), ('Indians', 'tribe', 260), ('Colony', 'nation', 1400)]:
    for f in glob.glob(A + d + '/*.*g'):
        n = norm(os.path.splitext(os.path.basename(f))[0]).replace('colony_', '')
        if n in ('back', 'emblems'): continue
        put(f, f'{name}/{n}', w)
put(A + 'Boards/Europe.png', 'europe', 1600); put(A + 'crate.png', 'crate', 80)
# Role paintings: the war's cards (royalist, rivalry), the militia (patriot), and the rulebook (rivalry, companier, patriot), which prints them, hence their size.
for n in ('royalist', 'patriot', 'rivalry', 'companier'): put(A + f'Roles/{n}.png', f'role/{n}', 900)
# The King's tactics (the small card drawn when the war starts) and the endings (the picture of the last screen).
for f in glob.glob(A + 'Tactics/*.png'): put(f, 'tactic/' + norm(os.path.splitext(os.path.basename(f))[0]), 300)
for f in glob.glob(A + 'Endings/*.png'): put(f, 'ending/' + norm(os.path.splitext(os.path.basename(f))[0]), 720)
# One picture for each event, from the art there is.
EVENTS = {'sugar_act': 'custom house', 'silver_fleet': 'galleon', 'seven_years_war': 'soldier', 'the_great_awakening': 'church', 'smallpox_epidemic': 'iroquois', 'stamp_act': 'newspaper', 'atlantic_storms': 'caravel', 'pontiacs_rebellion': 'cherokee', 'broken_treaties': 'sioux', 'black_market': 'smuggler', 'starving_time': 'colonist', 'prison_ships': 'criminal', 'common_sense': 'politician', 'industrial_boom': 'factory', 'salem_witch_trials': 'puritan', 'mutiny': 'sailor', 'sacred_forest': 'indian', 'el_dorado_rumors': 'inca', 'slave_rebellion': 'slave', 'treaty_of_paris': 'negotiant', 'the_boston_tea_party': 'docks', 'pirate_blockade': 'privateer'}
# And one for each ruin and wreck.
EVENTS |= {'natives_ambush': 'cherokee', 'predators_lair': 'trapper', 'golden_city': 'aztec', 'silver_mines': 'miner', 'survivor': 'adventurer', 'abandoned_fort': 'fort', 'hidden_granaries': 'farmer', 'smugglers_cave': 'smuggler', 'mere_rumors': 'scout', 'native_burial': 'apache', 'desecrated_burial': 'comanche', 'sacred_totem_circle': 'tupi', 'guide': 'indian', 'warrior_burial': 'sioux', 'bandeirante_tracks': 'conquistador', 'stone_wall': 'inca', 'protective_amulet': 'pueblo', 'defiled_shrine': 'arawak', 'lost_tomb': 'mapuche', 'trail_marker': 'caribs',
           'shipwreck': 'caravel', 'sunken_galleon': 'galleon', 'man_overboard': 'sailor', 'floating_cargo': 'fluyt', 'plague_ship': 'fluyt', 'drifting_frigate': 'frigate', 'pirate_ambush': 'privateer', 'sea_charts': 'navigator', 'smugglers_cache': 'smuggler', 'surviving_crew': 'captain', 'treacherous_reefs': 'frigate', 'slave_ship': 'slave', 'gutted_hull': 'shipyard', 'calm_seas': 'docks', 'capricious_official': 'politician', 'lost_relic': 'priest', 'message_in_a_bottle_1': 'negotiant', 'message_in_a_bottle_2': 'politician', 'message_in_a_bottle_3': 'fisherman', 'rich_reefs': 'corsair'}
found = {norm(os.path.splitext(os.path.basename(f))[0]): f for d in ('Units', 'Indians', 'Agents', 'Buildings') for f in glob.glob(A + d + '/*.*g')}
for e, n in EVENTS.items():
    # The whole picture: square art stays square, tall art is trimmed to 3:4 from the bottom.
    im = Image.open(found[norm(n)]).convert('RGB'); w, h = im.size; im = im.crop((0, 0, w, min(h, round(w * 4 / 3)))); im.thumbnail((720, 960)); im.save(O + f'event/{e}.webp', **WEBP)
os.makedirs(O + 'emblem', exist_ok=True)
for f in glob.glob(A + 'Emblems/*.svg'): open(O + 'emblem/' + os.path.basename(f).lower(), 'w').write(re.sub(r'fill:#0[06]0[06]0[06]', 'fill:#ffffff', open(f).read()).replace('<svg\n', '<svg\n   fill="#fff"\n', 1))
tex = {}
for t in ('ocean', 'forest', 'grassland', 'mountains', 'desert', 'tundra'):
    # Resized as a repeating tile (3 by 3, the middle kept), so that a seamless picture stays seamless at its edges.
    im = Image.open(A + f'Terrain/{t}.png').convert('RGB'); w, h = im.size; big = Image.new('RGB', (3 * w, 3 * h))
    for i in range(9): big.paste(im, (i % 3 * w, i // 3 * h))
    im = big.resize((672, 672)).crop((224, 224, 448, 448)); b = io.BytesIO(); im.save(b, 'WEBP', quality=80, method=6); tex[t] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
os.makedirs(R + '/packages/web/src/generated', exist_ok=True); open(R + '/packages/web/src/generated/textures.json', 'w').write(json.dumps(tex) + '\n')
# Report (FR-D-5): entities without a picture, and pictures that no entity uses. Paths follow `art` in src/data.ts.
game = json.load(open(R + '/packages/data/generated/gamedata.json'))
want = {'agent': {a['base'] for a in game['agents'].values()}, 'building': {('blacksmiths_shop' if b == 'workshop' else b) for b in game['buildings']},
        'father': set(game['fathers']), 'tactic': set(game['tactics']), 'tribe': set(game['tribes']), 'nation': set(game['nations']),
        'event': set(game['events']) | set(game['ruins']) | set(game['wrecks'])}
for kind, ids in want.items():
    have = {os.path.splitext(f)[0] for f in os.listdir(O + kind)}
    missing, unused = sorted(ids - have), sorted(have - ids - ({'seven_years_war'} if kind == 'event' else set()))
    print(f'{kind}: {len(ids)} needed, {len(missing)} missing{": " + ", ".join(missing) if missing else ""}; {len(unused)} unused{": " + ", ".join(unused) if unused else ""}')
