// Curated search terms for meals — optimised for food photography results

const OVERRIDES: [RegExp, string][] = [
  // ── Malaysian ────────────────────────────────────────────────────────────
  [/nasi lemak/i,             'nasi lemak coconut rice anchovies fried egg'],
  [/roti canai/i,             'roti canai flatbread dhal curry'],
  [/char kway teow/i,         'char kuay teow wok fried flat noodles'],
  [/nasi goreng/i,            'nasi goreng fried rice egg asian'],
  [/laksa/i,                  'laksa coconut curry noodle soup bowl'],
  [/rendang/i,                'beef rendang dry curry coconut'],
  [/bak kut teh/i,            'bak kut teh pork rib herbal soup'],
  [/ayam masak merah/i,       'chicken red tomato sauce malaysian'],
  [/sambal udang/i,           'sambal prawn spicy chili stir fry'],
  [/mee soto/i,               'chicken noodle soup golden broth'],
  [/congee/i,                 'chicken congee rice porridge bowl'],
  [/hainanese chicken/i,      'hainanese chicken poached rice ginger'],
  [/wonton/i,                 'wonton noodles bbq pork soup'],
  [/mee goreng/i,             'mee goreng fried yellow noodles spicy'],
  [/kaya toast/i,             'kaya toast coconut jam butter coffee'],
  [/tau fu fa/i,              'silken tofu pudding ginger syrup'],
  [/char siu/i,               'char siu bbq pork glazed rice'],
  [/dim sum|bao/i,            'dim sum steamed bao dumplings'],
  // ── Japanese / Korean ────────────────────────────────────────────────────
  [/teriyaki/i,               'chicken teriyaki glazed rice japanese'],
  [/ramen/i,                  'ramen noodle soup soft boiled egg'],
  [/miso/i,                   'miso ramen soup japanese noodles'],
  [/bibimbap/i,               'bibimbap korean rice bowl vegetables egg'],
  [/bulgogi/i,                'beef bulgogi korean grilled marinated'],
  [/soba/i,                   'soba noodle salad sesame dressing'],
  // ── Thai ─────────────────────────────────────────────────────────────────
  [/tom yum/i,                'tom yum prawn soup thai spicy lemongrass'],
  [/thai basil/i,             'thai basil chicken stir fry jasmine rice'],
  [/pad thai/i,               'pad thai rice noodles prawn peanuts'],
  // ── Indian ───────────────────────────────────────────────────────────────
  [/butter chicken/i,         'butter chicken tikka masala creamy curry'],
  [/dhal/i,                   'lentil dal curry soup spiced'],
  [/biryani/i,                'chicken biryani aromatic basmati rice'],
  // ── Breakfast ────────────────────────────────────────────────────────────
  [/overnight oats/i,         'overnight oats banana honey jar breakfast'],
  [/scrambled eggs/i,         'scrambled eggs wholegrain toast breakfast'],
  [/chia seed pudding/i,      'chia seed pudding mango coconut bowl'],
  [/greek yogurt/i,           'greek yogurt granola berries honey parfait'],
  [/smoothie bowl/i,          'açaí smoothie bowl colorful fruit toppings'],
  [/smoothie/i,               'fruit protein smoothie healthy glass'],
  [/pancake/i,                'fluffy pancakes maple syrup stack breakfast'],
  [/waffle/i,                 'waffles golden crispy honey breakfast'],
  [/french toast/i,           'french toast berries icing sugar'],
  [/avocado toast/i,          'avocado toast smashed chilli flakes breakfast'],
  [/breakfast burrito/i,      'breakfast burrito eggs wrap morning'],
  [/oat|porridge|muesli|bircher/i, 'oatmeal breakfast bowl warm healthy'],
  [/egg|omelette|frittata/i,  'eggs breakfast healthy plate'],
  // ── Salads / Bowls ────────────────────────────────────────────────────────
  [/caesar salad/i,           'caesar salad romaine chicken parmesan'],
  [/buddha bowl/i,            'buddha bowl colourful grains vegetables'],
  [/caprese/i,                'caprese salad tomato mozzarella basil'],
  [/salad/i,                  'fresh salad healthy greens colourful'],
  [/quinoa.*bowl|bowl.*quinoa/i, 'quinoa bowl grilled chicken vegetables'],
  // ── Pasta / Italian ──────────────────────────────────────────────────────
  [/bolognese/i,              'spaghetti bolognese meat sauce parmesan'],
  [/pasta primavera/i,        'pasta primavera spring vegetables light'],
  [/arrabiata/i,              'pasta arrabiata spicy tomato sauce basil'],
  [/risotto/i,                'mushroom risotto creamy parmesan'],
  [/pasta|spaghetti/i,        'pasta italian food plate'],
  // ── Soup / Stew ──────────────────────────────────────────────────────────
  [/lentil soup/i,            'lentil red soup healthy bowl spiced'],
  [/chickpea.*stew|stew.*chickpea/i, 'chickpea spinach stew mediterranean'],
  [/soup|stew|broth/i,        'homemade soup warm bowl healthy'],
  // ── Protein Mains ────────────────────────────────────────────────────────
  [/grilled chicken/i,        'grilled chicken breast herbs lemon plate'],
  [/baked salmon/i,           'baked salmon fillet herbs lemon rice'],
  [/grilled salmon/i,         'grilled salmon asparagus healthy plate'],
  [/tuna steak/i,             'seared ahi tuna steak salad'],
  [/barramundi/i,             'barramundi fish fillet pan seared'],
  [/lamb chop/i,              'lamb chops grilled rosemary mint sauce'],
  [/pork/i,                   'pork dish roasted cooked plate'],
  [/beef/i,                   'beef dish cooked plate restaurant'],
  [/chicken/i,                'chicken meal cooked plate healthy'],
  [/fish|salmon|tuna|prawn/i, 'seafood fish healthy plate meal'],
  // ── Vegetarian / Vegan ────────────────────────────────────────────────────
  [/tofu/i,                   'crispy tofu stir fry asian vegetables'],
  [/vegetable stir.?fry/i,    'vegetable stir fry colourful wok'],
  [/veggie|vegetarian/i,      'vegetarian healthy meal colourful'],
  [/vegan/i,                  'vegan healthy plant based meal'],
  // ── Sandwiches / Wraps ────────────────────────────────────────────────────
  [/club sandwich/i,          'club sandwich triple decker lunch'],
  [/sandwich/i,               'healthy sandwich lunch whole grain bread'],
  [/quesadilla/i,             'cheese quesadilla crispy mexican'],
  [/wrap|pita/i,              'healthy wrap lunch food'],
  // ── Snacks ────────────────────────────────────────────────────────────────
  [/hummus/i,                 'hummus vegetables dip healthy snack'],
  [/energy ball/i,            'healthy energy balls oats peanut butter'],
  [/roasted chickpea/i,       'roasted chickpeas crispy snack bowl'],
  [/fruit salad/i,            'tropical fruit salad colourful healthy'],
  [/mango lassi/i,            'mango lassi drink yellow yogurt glass'],
  [/yogurt/i,                 'yogurt bowl berries healthy snack'],
  [/protein.*bar|bar.*protein/i, 'protein energy bar healthy snack'],
  [/nuts|almond|walnut/i,     'mixed nuts bowl healthy snack'],
  [/chocolate/i,              'dark chocolate almonds healthy snack'],
  [/edamame/i,                'steamed edamame salt healthy snack'],
  [/rice cake/i,              'rice cakes avocado light snack'],
  [/crackers/i,               'wholegrain crackers cheese healthy snack'],
];

const STOP_WORDS = new Set([
  'with','and','on','in','a','the','of','for','to','de','le','la',
  'healthy','fresh','style','homemade','easy','simple','classic',
  'baked','grilled','steamed','fried','stir','roasted',
]);

export function generateSearchTerm(mealName: string): string {
  for (const [re, term] of OVERRIDES) {
    if (re.test(mealName)) return term;
  }

  // Auto-generate from meaningful words in the name
  const keywords = mealName
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w))
    .slice(0, 4)
    .join(' ');

  return `healthy ${keywords} food photography`;
}
