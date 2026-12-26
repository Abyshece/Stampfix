import type { LookId } from '../pageLooks/looks';
import type { DemoCategory } from './demoCategories';

// Ready-made demos for more kinds of shop (Admin > Demo pages > New demo, and
// stampfix.app/demo/<id>). Text and menu are written once with both languages
// side by side: "English | Deutsch". A part without " | " is the same in both.

type Both = [en: string, de: string];

const side = (s: string, i: 0 | 1) => (s.split(' | ')[i] ?? s).trim();
/** One language of a menu written as "Lentil soup | Linsensuppe; 6.50; ...". */
const menuIn = (menu: string, i: 0 | 1) => menu.trim().split('\n').map((line) => {
  if (line.startsWith('#')) return `# ${side(line.slice(1), i)}`;
  return line.split(';').map((p, n) => (n === 1 && i === 1 ? p.trim().replace('.', ',') : side(p, i))).join('; ');
}).join('\n');

const kind = (
  id: string, label: string, icon: string, cardColor: string, theme: LookId, maxStamps: number,
  sample: Both, about: Both, offer: Both, menu: string, services = false,
): DemoCategory => ({
  id, label, icon, cardColor, maxStamps, services,
  look: { background: 'cream', headingStyle: 'serif' },
  page: { theme, cover: 1, avatar: 2 },
  sample: { en: sample[0], de: sample[1] },
  text: {
    en: { about: about[0], offer: offer[0], menu: menuIn(menu, 0) },
    de: { about: about[1], offer: offer[1], menu: menuIn(menu, 1) },
  },
});

export const RESTAURANT_KINDS: DemoCategory[] = [
  kind('indian-restaurants', 'Indian restaurant', '🍛', '#B4460F', 'playful', 8, ['Saffron House', 'Saffron House'],
    ['Curries simmered slowly, naan straight from the tandoor and spices we grind ourselves. Eat in or take away.', 'Langsam geschmorte Currys, Naan direkt aus dem Tandoor und selbst gemahlene Gewürze. Zum Hieressen oder Mitnehmen.'],
    ['a free curry', 'ein Curry gratis'], `
# Starters | Vorspeisen
Vegetable samosas | Gemüse-Samosas; 5.90; Crisp pastry, potato, peas, tamarind chutney | Knuspriger Teig, Kartoffel, Erbsen, Tamarinden-Chutney; vegan, mild, popular
Onion bhaji | Zwiebel-Bhaji; 5.50; Fried in chickpea batter | In Kichererbsenteig frittiert; vegan, mild
# Curries | Currys
Butter chicken; 14.90; Tandoori chicken in a creamy tomato sauce | Tandoori-Hähnchen in cremiger Tomatensoße; nonveg, mild, popular
Palak paneer; 13.50; Spinach and Indian cheese | Spinat mit indischem Käse; veg, mild
Lamb rogan josh | Lamm Rogan Josh; 16.90; Slow-cooked with Kashmiri chilli | Langsam geschmort mit Kaschmir-Chili; nonveg, hot
Chana masala; 12.50; Chickpeas, tomato, ginger | Kichererbsen, Tomate, Ingwer; vegan, medium
# Tandoor and drinks | Tandoor und Getränke
Garlic naan | Knoblauch-Naan; 3.90; veg, popular
Chicken biryani | Hähnchen-Biryani; 14.50; Basmati rice, saffron, raita | Basmatireis, Safran, Raita; nonveg, medium
Mango lassi | Mango-Lassi; 4.50; veg`),
  kind('italian-restaurants', 'Italian restaurant', '🍝', '#2F5D3A', 'amalfi', 8, ['Trattoria Bella', 'Trattoria Bella'],
    ['Fresh pasta made every morning, slow sauces and a good glass of wine. Like Sunday lunch at nonna\'s.', 'Jeden Morgen frische Pasta, lange gekochte Soßen und ein gutes Glas Wein. Wie Sonntagsessen bei der Nonna.'],
    ['a free pasta', 'eine Pasta gratis'], `
# Antipasti
Bruschetta; 6.90; Tomato, garlic, basil | Tomate, Knoblauch, Basilikum; vegan, popular
Burrata; 11.50; Cherry tomatoes, olive oil | Kirschtomaten, Olivenöl; veg
# Pasta
Spaghetti carbonara; 14.50; Guanciale, egg, pecorino | Guanciale, Ei, Pecorino; nonveg, popular
Tagliatelle al ragù; 15.50; Beef sauce, cooked for six hours | Rinderragout, sechs Stunden gekocht; nonveg
Cacio e pepe; 13.50; Pecorino and black pepper | Pecorino und schwarzer Pfeffer; veg
Truffle ravioli | Trüffel-Ravioli; 17.90; Butter and sage | Butter und Salbei; veg, new
# Dessert
Tiramisu; 6.90; Made here | Hausgemacht; veg, popular
Panna cotta; 6.50; Raspberry sauce | Himbeersoße; nonveg
House wine, 0.2 l | Hauswein, 0,2 l; 6.50; Red or white | Rot oder weiß`),
  kind('sushi-restaurants', 'Sushi restaurant', '🍣', '#9F1D20', 'izakaya', 8, ['Sakura Sushi', 'Sakura Sushi'],
    ['Nigiri, rolls and bowls made to order with fish delivered fresh every morning.', 'Nigiri, Rollen und Bowls frisch zubereitet, mit Fisch, der jeden Morgen geliefert wird.'],
    ['a free sushi roll', 'eine Sushi-Rolle gratis'], `
# Nigiri and sashimi | Nigiri und Sashimi
Salmon nigiri, 2 pieces | Lachs-Nigiri, 2 Stück; 5.50; nonveg, popular
Tuna nigiri, 2 pieces | Thunfisch-Nigiri, 2 Stück; 6.50; nonveg
Sashimi mix; 17.90; Nine slices of salmon, tuna and sea bass | Neun Scheiben Lachs, Thunfisch und Wolfsbarsch; nonveg
# Rolls | Rollen
California roll | California Roll; 9.90; Crab, avocado, cucumber | Krebs, Avocado, Gurke; nonveg
Dragon roll | Dragon Roll; 14.50; Prawn tempura, avocado, unagi sauce | Garnelen-Tempura, Avocado, Unagi-Soße; nonveg, popular
Avocado maki | Avocado-Maki; 5.50; vegan
# Sides | Beilagen
Miso soup | Misosuppe; 3.90; Tofu, wakame, spring onion | Tofu, Wakame, Frühlingszwiebel; nonveg
Edamame; 4.90; With sea salt | Mit Meersalz; vegan
Mochi; 5.50; Two pieces | Zwei Stück; veg, new`),
  kind('ramen-bars', 'Ramen bar', '🍜', '#C2410C', 'neon', 8, ['Noodle Street', 'Noodle Street'],
    ['Broth cooked for 18 hours, springy noodles and gyoza from the pan. Hot bowls, fast.', '18 Stunden gekochte Brühe, bissfeste Nudeln und Gyoza aus der Pfanne. Heiße Schüsseln, schnell serviert.'],
    ['a free ramen', 'eine Ramen gratis'], `
# Ramen
Tonkotsu ramen; 14.90; Pork broth, chashu, soft egg | Schweinebrühe, Chashu, weiches Ei; nonveg, popular
Spicy miso ramen | Scharfe Miso-Ramen; 14.50; Minced pork, corn, chilli oil | Schweinehack, Mais, Chiliöl; nonveg, hot
Shoyu chicken ramen | Shoyu-Ramen mit Hähnchen; 13.90; Soy broth, bamboo, nori | Sojabrühe, Bambus, Nori; nonveg
Vegan tantanmen | Vegane Tantanmen; 13.90; Sesame, tofu, pak choi | Sesam, Tofu, Pak Choi; vegan, medium, new
# Sides | Beilagen
Pork gyoza, 5 pieces | Gyoza mit Schwein, 5 Stück; 6.90; nonveg, popular
Karaage; 7.50; Fried chicken, lemon mayo | Frittiertes Hähnchen, Zitronenmayo; nonveg
Extra soft egg | Extra weiches Ei; 1.90; veg
Yuzu lemonade | Yuzu-Limonade; 4.50; vegan`),
  kind('chinese-restaurants', 'Chinese restaurant', '🥟', '#B91C1C', 'colourblock', 8, ['Golden Wok', 'Goldener Wok'],
    ['Dumplings folded by hand and wok dishes cooked over a roaring flame.', 'Von Hand gefaltete Teigtaschen und Wok-Gerichte über starker Flamme.'],
    ['a free main dish', 'ein Hauptgericht gratis'], `
# Dim sum
Steamed prawn dumplings | Gedämpfte Garnelen-Teigtaschen; 6.90; Four pieces | Vier Stück; nonveg, popular
Pork buns | Schweinefleisch-Bao; 6.50; Two fluffy steamed buns | Zwei fluffige Dampfbrötchen; nonveg
Spring rolls | Frühlingsrollen; 4.90; Vegetables and glass noodles | Gemüse und Glasnudeln; vegan
# From the wok | Aus dem Wok
Kung pao chicken | Kung-Pao-Hähnchen; 13.90; Peanuts, dried chilli | Erdnüsse, getrocknete Chilis; nonveg, hot, popular
Mapo tofu; 12.50; Sichuan pepper, chilli bean sauce | Sichuanpfeffer, Chili-Bohnen-Soße; vegan, hot
Beef chow mein | Chow Mein mit Rind; 13.50; Fried noodles, bean sprouts | Gebratene Nudeln, Sprossen; nonveg
Half crispy duck | Halbe knusprige Ente; 18.90; Pancakes, cucumber, hoisin | Pfannkuchen, Gurke, Hoisin; nonveg
Egg fried rice | Gebratener Reis mit Ei; 6.50; veg
Jasmine tea | Jasmintee; 3.50; vegan`),
  kind('thai-restaurants', 'Thai restaurant', '🌶️', '#6D28D9', 'greenhouse', 8, ['Baan Thai', 'Baan Thai'],
    ['Pad thai, green curry and papaya salad, sweet, sour, salty and as hot as you like.', 'Pad Thai, grünes Curry und Papayasalat: süß, sauer, salzig und so scharf, wie du es magst.'],
    ['a free pad thai', 'ein Pad Thai gratis'], `
# Starters | Vorspeisen
Chicken satay | Hähnchen-Satay; 7.50; Peanut sauce | Erdnusssoße; nonveg, popular
Papaya salad | Papayasalat; 8.90; Lime, peanuts, fish sauce | Limette, Erdnüsse, Fischsoße; nonveg, hot
Tom kha soup | Tom-Kha-Suppe; 6.90; Coconut milk, galangal, chicken | Kokosmilch, Galgant, Hähnchen; nonveg, mild
# Mains | Hauptgerichte
Pad thai with prawns | Pad Thai mit Garnelen; 14.90; Rice noodles, tamarind, egg | Reisnudeln, Tamarinde, Ei; nonveg, popular
Green curry with chicken | Grünes Curry mit Hähnchen; 14.50; Thai basil, aubergine | Thai-Basilikum, Aubergine; nonveg, hot
Massaman beef | Massaman mit Rind; 15.90; Potato, peanut, cinnamon | Kartoffel, Erdnuss, Zimt; nonveg, medium
Tofu with cashews | Tofu mit Cashews; 12.90; vegan, mild
# Sweet and drinks | Süßes und Getränke
Mango sticky rice | Mango mit Klebreis; 6.90; Coconut cream | Kokoscreme; vegan, new
Thai iced tea | Thai-Eistee; 4.50; veg`),
  kind('vietnamese-restaurants', 'Vietnamese restaurant', '🍲', '#0F766E', 'postcard', 8, ['Pho Corner', 'Pho Ecke'],
    ['Pho, summer rolls and crisp banh mi with plenty of fresh herbs.', 'Pho, Sommerrollen und knuspriges Banh Mi mit vielen frischen Kräutern.'],
    ['a free pho', 'eine Pho gratis'], `
# Soups and bowls | Suppen und Bowls
Beef pho | Pho mit Rind; 13.50; Broth cooked for 12 hours, rice noodles, herbs | 12 Stunden gekochte Brühe, Reisnudeln, Kräuter; nonveg, popular
Tofu pho | Pho mit Tofu; 12.50; Vegetable broth, mushrooms | Gemüsebrühe, Pilze; vegan
Bun bo nam bo; 13.90; Warm beef, noodles, peanuts, salad | Warmes Rind, Nudeln, Erdnüsse, Salat; nonveg
# Rolls and banh mi | Rollen und Banh Mi
Summer rolls with prawns | Sommerrollen mit Garnelen; 6.50; Two rolls, peanut dip | Zwei Rollen, Erdnussdip; nonveg, popular
Crispy spring rolls | Knusprige Frühlingsrollen; 6.50; Pork and mushrooms | Schweinefleisch und Pilze; nonveg
Banh mi with grilled pork | Banh Mi mit Grillfleisch; 8.50; Pickles, coriander, chilli | Eingelegtes Gemüse, Koriander, Chili; nonveg, medium
# Drinks | Getränke
Vietnamese iced coffee | Vietnamesischer Eiskaffee; 4.50; Condensed milk | Kondensmilch; veg, popular
Fresh lime soda | Frische Limettenlimonade; 4.20; vegan`),
  kind('korean-restaurants', 'Korean restaurant', '🥢', '#BE123C', 'sticker', 8, ['Seoul Kitchen', 'Seoul Küche'],
    ['Bibimbap, table barbecue and fried chicken with our own kimchi.', 'Bibimbap, Tischgrill und Fried Chicken mit hausgemachtem Kimchi.'],
    ['a free bibimbap', 'ein Bibimbap gratis'], `
# Rice and noodles | Reis und Nudeln
Beef bibimbap | Bibimbap mit Rind; 14.50; Hot stone bowl, vegetables, fried egg | Heiße Steinschüssel, Gemüse, Spiegelei; nonveg, medium, popular
Japchae; 12.90; Glass noodles, mushrooms, sesame | Glasnudeln, Pilze, Sesam; vegan
Kimchi stew | Kimchi-Eintopf; 13.50; Pork and tofu | Schweinefleisch und Tofu; nonveg, hot
# Barbecue and chicken | Grill und Hähnchen
Bulgogi; 17.90; Marinated beef, lettuce, ssamjang | Mariniertes Rind, Salatblätter, Ssamjang; nonveg, popular
Korean fried chicken | Koreanisches Fried Chicken; 12.90; Sweet chilli glaze | Süß-scharfe Glasur; nonveg, medium
# Small plates | Kleine Gerichte
Tteokbokki; 8.50; Rice cakes in spicy sauce | Reiskuchen in scharfer Soße; nonveg, hot
Kimchi; 3.90; Made here | Hausgemacht; nonveg, medium
Mandu, 5 pieces | Mandu, 5 Stück; 6.90; Fried dumplings | Gebratene Teigtaschen; nonveg, new`),
  kind('mexican-restaurants', 'Mexican restaurant', '🌮', '#D9480F', 'hotsauce', 8, ['Casa Taco', 'Casa Taco'],
    ['Corn tortillas pressed here, slow-cooked fillings and salsas from mild to fiery.', 'Selbst gepresste Maistortillas, langsam gegarte Füllungen und Salsas von mild bis feurig.'],
    ['three free tacos', 'drei Tacos gratis'], `
# Tacos
Tacos al pastor; 10.90; Pork, pineapple, coriander | Schwein, Ananas, Koriander; nonveg, medium, popular
Fish tacos | Fisch-Tacos; 11.90; Lime slaw, chipotle mayo | Limetten-Krautsalat, Chipotle-Mayo; nonveg, mild
Mushroom tacos | Pilz-Tacos; 9.90; Black beans, salsa verde | Schwarze Bohnen, Salsa verde; vegan, medium
# Burritos and more | Burritos und mehr
Beef burrito | Rindfleisch-Burrito; 12.50; Rice, beans, cheese | Reis, Bohnen, Käse; nonveg, medium, popular
Cheese quesadilla | Käse-Quesadilla; 8.90; Pico de gallo; veg
Nachos with guacamole | Nachos mit Guacamole; 8.50; Made to order | Frisch zubereitet; vegan
# Sweet and drinks | Süßes und Getränke
Churros; 5.90; Chocolate sauce | Schokoladensoße; veg, new
Margarita; 9.50; Tequila, lime, salt | Tequila, Limette, Salz
Hibiscus water | Hibiskuswasser; 3.90; vegan`),
  kind('greek-restaurants', 'Greek restaurant', '🫒', '#1D4ED8', 'postcard', 8, ['Taverna Olympia', 'Taverna Olympia'],
    ['Grilled souvlaki, meze to share and olive oil from a family grove.', 'Gegrilltes Souvlaki, Meze zum Teilen und Olivenöl vom Familienhain.'],
    ['a free gyros', 'ein Gyros gratis'], `
# Meze
Tzatziki with pita | Tzatziki mit Pita; 5.90; veg, popular
Grilled halloumi | Gegrillter Halloumi; 7.90; Lemon and oregano | Zitrone und Oregano; veg
Stuffed vine leaves | Gefüllte Weinblätter; 6.50; Rice and herbs | Reis und Kräuter; vegan
# From the grill | Vom Grill
Gyros plate | Gyros-Teller; 13.90; Fries, tzatziki, onions | Pommes, Tzatziki, Zwiebeln; nonveg, popular
Chicken souvlaki | Hähnchen-Souvlaki; 14.50; Two skewers, rice | Zwei Spieße, Reis; nonveg
Lamb chops | Lammkoteletts; 19.90; Lemon potatoes | Zitronenkartoffeln; nonveg
# Classics | Klassiker
Moussaka; 13.50; Aubergine, minced beef, béchamel | Aubergine, Rinderhack, Béchamel; nonveg
Greek salad | Griechischer Salat; 9.50; Feta, olives, cucumber | Feta, Oliven, Gurke; veg
Baklava; 4.90; veg, new`),
  kind('turkish-restaurants', 'Turkish restaurant', '🥙', '#A21C1C', 'streetfood', 8, ['Anatolia Grill', 'Anatolia Grill'],
    ['Kebabs over charcoal, pide from the stone oven and tea on the house.', 'Kebab vom Holzkohlegrill, Pide aus dem Steinofen und Tee aufs Haus.'],
    ['a free kebab', 'einen Kebab gratis'], `
# From the grill | Vom Grill
Adana kebab; 15.50; Minced lamb, grilled peppers, bulgur | Lammhack, gegrillte Paprika, Bulgur; nonveg, hot, halal, popular
Chicken shish | Hähnchenspieß; 14.50; Rice, salad, garlic yoghurt | Reis, Salat, Knoblauchjoghurt; nonveg, halal
Iskender; 16.50; Döner, tomato sauce, yoghurt | Döner, Tomatensoße, Joghurt; nonveg, halal
# Pide and meze | Pide und Meze
Pide with sucuk | Pide mit Sucuk; 11.50; Garlic sausage, cheese | Knoblauchwurst, Käse; nonveg, halal
Spinach and feta pide | Pide mit Spinat und Feta; 10.50; veg
Lentil soup | Linsensuppe; 5.50; Mint and lemon | Minze und Zitrone; vegan, popular
Mixed meze plate | Gemischter Meze-Teller; 12.90; Hummus, ezme, aubergine | Hummus, Ezme, Aubergine; vegan
# Sweet and tea | Süßes und Tee
Künefe; 7.50; Warm cheese pastry, pistachio | Warmes Käsegebäck, Pistazie; veg, new
Turkish tea | Türkischer Tee; 1.80; vegan`),
  kind('lebanese-restaurants', 'Lebanese restaurant', '🧆', '#4D7C0F', 'gingham', 8, ['Cedar Kitchen', 'Zedernküche'],
    ['Creamy hummus, crisp falafel and flatbread from the oven. Best shared.', 'Cremiger Hummus, knusprige Falafel und Fladenbrot aus dem Ofen. Am besten zum Teilen.'],
    ['a free mezze plate', 'einen Mezze-Teller gratis'], `
# Mezze
Hummus; 5.90; Tahini, olive oil, warm bread | Tahini, Olivenöl, warmes Brot; vegan, popular
Falafel, 6 pieces | Falafel, 6 Stück; 6.90; Tarator sauce | Tarator-Soße; vegan, popular
Tabbouleh | Taboulé; 6.50; Parsley, mint, bulgur | Petersilie, Minze, Bulgur; vegan
Baba ghanoush; 6.50; Smoked aubergine | Geräucherte Aubergine; vegan
# Mains | Hauptgerichte
Chicken shawarma plate | Hähnchen-Schawarma-Teller; 13.90; Garlic sauce, pickles, rice | Knoblauchsoße, Eingelegtes, Reis; nonveg, halal
Mixed grill | Gemischter Grillteller; 18.50; Kafta, chicken, lamb | Kafta, Hähnchen, Lamm; nonveg, halal
Manakish with za'atar | Manakisch mit Zatar; 6.50; Flatbread from the oven | Fladenbrot aus dem Ofen; vegan
# Drinks | Getränke
Mint lemonade | Minz-Limonade; 4.20; vegan, new`),
  kind('tapas-bars', 'Spanish tapas bar', '🥘', '#B45309', 'retro', 8, ['Casa Lola', 'Casa Lola'],
    ['Small plates to share, paella at the weekend and cold vermouth.', 'Kleine Teller zum Teilen, Paella am Wochenende und kühler Wermut.'],
    ['a free tapa', 'eine Tapa gratis'], `
# Tapas
Patatas bravas; 5.90; Fried potatoes, spicy tomato sauce | Frittierte Kartoffeln, scharfe Tomatensoße; vegan, medium, popular
Garlic prawns | Knoblauchgarnelen; 9.90; Olive oil, chilli | Olivenöl, Chili; nonveg, mild, popular
Ham croquettes | Schinkenkroketten; 6.90; nonveg
Padrón peppers | Pimientos de Padrón; 6.50; Sea salt | Meersalz; vegan
Tortilla española; 5.90; Potato and egg | Kartoffel und Ei; veg
# To share | Zum Teilen
Seafood paella for two | Paella mit Meeresfrüchten für zwei; 34.00; Saffron rice, mussels, prawns | Safranreis, Muscheln, Garnelen; nonveg
Ibérico ham | Ibérico-Schinken; 14.90; nonveg
# Drinks | Getränke
Sangria, 0.3 l | Sangria, 0,3 l; 7.50
Red vermouth | Roter Wermut; 6.50; Orange and olive | Orange und Olive; new`),
  kind('french-bistros', 'French bistro', '🥖', '#1E3A5F', 'bistro', 6, ['Chez Margot', 'Chez Margot'],
    ['Steak frites, onion soup and a daily menu on the board. Bon appétit.', 'Steak frites, Zwiebelsuppe und ein Tagesmenü auf der Tafel. Bon appétit.'],
    ['a free dessert', 'ein Dessert gratis'], `
# Entrées
French onion soup | Französische Zwiebelsuppe; 8.90; Gruyère toast | Gruyère-Toast; nonveg, popular
Snails with garlic butter | Schnecken mit Knoblauchbutter; 10.90; nonveg
Goat's cheese salad | Salat mit Ziegenkäse; 9.90; Walnuts and honey | Walnüsse und Honig; veg
# Plats
Steak frites; 24.90; Rump steak, fries, béarnaise | Rumpsteak, Pommes, Béarnaise; nonveg, popular
Boeuf bourguignon; 21.50; Red wine, carrots, mash | Rotwein, Karotten, Püree; nonveg
Moules marinières; 18.90; Mussels, white wine, fries | Muscheln, Weißwein, Pommes; nonveg
Ratatouille; 14.90; vegan
# Desserts
Crème brûlée; 7.50; Vanilla | Vanille; veg, popular
Tarte tatin; 7.90; Warm apple, crème fraîche | Warmer Apfel, Crème fraîche; veg`),
  kind('german-restaurants', 'German restaurant', '🥨', '#1F4D2B', 'tavern', 8, ['The Old Mill', 'Alte Mühle'],
    ['Schnitzel, roast pork and fresh beer in a warm wooden dining room.', 'Schnitzel, Schweinebraten und frisch gezapftes Bier in der gemütlichen Stube.'],
    ['a free schnitzel', 'ein Schnitzel gratis'], `
# Starters | Vorspeisen
Pretzel with Obatzda | Brezel mit Obatzda; 6.90; Bavarian cheese spread | Bayerische Käsecreme; veg, popular
Pancake soup | Flädlesuppe; 5.50; Clear beef broth | Klare Rinderbrühe; nonveg
# Mains | Hauptgerichte
Pork schnitzel | Schweineschnitzel; 15.90; Fries and lemon | Pommes und Zitrone; nonveg, popular
Roast pork | Schweinebraten; 16.50; Dumpling, dark beer gravy | Knödel, Dunkelbiersoße; nonveg
Bratwurst with sauerkraut | Bratwurst mit Sauerkraut; 12.90; Three sausages, mustard | Drei Würste, Senf; nonveg
Cheese spaetzle | Käsespätzle; 12.50; Fried onions, side salad | Röstzwiebeln, Beilagensalat; veg
# Sweet and beer | Süßes und Bier
Apple strudel | Apfelstrudel; 6.50; Vanilla sauce | Vanillesoße; veg
Kaiserschmarrn; 9.90; Plum compote | Zwetschgenröster; veg, new
Draught lager, 0.5 l | Helles vom Fass, 0,5 l; 4.50`),
  kind('burger-restaurants', 'Burger restaurant', '🍔', '#C2410C', 'diner', 8, ['Smash & Stack', 'Burgerwerk'],
    ['Beef smashed to order, soft brioche buns and crisp fries.', 'Frisch gesmashtes Rindfleisch, weiche Brioche-Buns und knusprige Pommes.'],
    ['a free burger', 'einen Burger gratis'], `
# Burgers | Burger
Classic cheeseburger | Klassischer Cheeseburger; 10.50; Beef, cheddar, pickles, house sauce | Rind, Cheddar, Gurke, Haussoße; nonveg, popular
Double smash | Double Smash; 13.50; Two patties, caramelised onions | Zwei Pattys, karamellisierte Zwiebeln; nonveg, popular
Crispy chicken burger | Crispy-Chicken-Burger; 11.50; Slaw, spicy mayo | Krautsalat, scharfe Mayo; nonveg, medium
Plant burger | Pflanzen-Burger; 11.50; Vegan patty, avocado | Veganes Patty, Avocado; vegan, new
# Sides | Beilagen
Fries | Pommes; 3.90; vegan
Loaded cheese fries | Käsepommes; 6.50; Bacon and jalapeños | Bacon und Jalapeños; nonveg, medium
Onion rings | Zwiebelringe; 4.90; veg
# Shakes
Vanilla milkshake | Vanille-Milchshake; 5.90; veg
Homemade iced tea | Hausgemachter Eistee; 3.90; vegan`),
  kind('steakhouses', 'Steakhouse', '🥩', '#3F1D1D', 'luxe', 6, ['Prime & Ember', 'Glut & Feuer'],
    ['Dry-aged cuts over open fire, classic sides and a deep wine list.', 'Trocken gereifte Steaks vom offenen Feuer, klassische Beilagen und eine große Weinkarte.'],
    ['a free side and dessert', 'eine Beilage und ein Dessert gratis'], `
# Starters | Vorspeisen
Beef tartare | Rindertatar; 14.90; Capers, egg yolk, toast | Kapern, Eigelb, Toast; nonveg, popular
Caesar salad | Caesar Salad; 11.50; Parmesan, anchovy dressing | Parmesan, Sardellendressing; nonveg
# Steaks
Ribeye, 300 g; 36.90; Dry-aged for 28 days | 28 Tage trocken gereift; nonveg, popular
Fillet, 200 g | Filet, 200 g; 38.90; The most tender cut | Das zarteste Stück; nonveg
Rump steak, 250 g | Rumpsteak, 250 g; 28.90; nonveg
Tomahawk for two | Tomahawk für zwei; 89.00; About 1 kg, carved at the table | Etwa 1 kg, am Tisch tranchiert; nonveg
# Sides | Beilagen
Truffle fries | Trüffelpommes; 7.50; Parmesan; veg
Creamed spinach | Rahmspinat; 6.50; veg
Peppercorn sauce | Pfeffersoße; 3.50; nonveg`),
  kind('bbq-restaurants', 'Barbecue restaurant', '🍖', '#7C2D12', 'floursack', 8, ['Smokehouse 12', 'Smokehouse 12'],
    ['Brisket and ribs smoked for 12 hours over beech wood. Come early, it sells out.', '12 Stunden über Buchenholz geräucherte Brisket und Ribs. Komm früh, es ist schnell weg.'],
    ['a free pulled pork bun', 'ein Pulled-Pork-Brötchen gratis'], `
# From the smoker | Aus dem Smoker
Beef brisket | Rinderbrust (Brisket); 18.90; 200 g, pickles, white bread | 200 g, Gurken, Weißbrot; nonveg, popular
Baby back ribs | Baby-Back-Ribs; 19.90; Sticky house glaze | Klebrige Hausglasur; nonveg, popular
Pulled pork bun | Pulled-Pork-Brötchen; 11.50; Coleslaw | Krautsalat; nonveg
Smoked chicken | Geräuchertes Hähnchen; 13.90; Half a bird | Ein halbes Hähnchen; nonveg
Smoked jackfruit bun | Brötchen mit geräucherter Jackfruit; 10.90; vegan, new
# Sides | Beilagen
Mac and cheese; 5.90; veg
Corn on the cob | Maiskolben; 4.50; Smoked butter | Rauchbutter; veg
Coleslaw | Krautsalat; 3.90; veg
Baked beans; 4.50; nonveg, mild`),
  kind('seafood-restaurants', 'Seafood restaurant', '🦐', '#0369A1', 'deep', 6, ['The Harbour', 'Hafenküche'],
    ['Whatever the boats bring in: grilled, fried or straight from the shell.', 'Was die Boote bringen: gegrillt, gebraten oder direkt aus der Schale.'],
    ['a free fish and chips', 'einmal Fish and Chips gratis'], `
# Raw and small | Roh und klein
Oysters, 6 pieces | Austern, 6 Stück; 18.00; Lemon, shallot vinegar | Zitrone, Schalottenessig; nonveg, popular
Prawn cocktail | Garnelencocktail; 11.90; nonveg
Fish soup | Fischsuppe; 9.90; Saffron, fennel, bread | Safran, Fenchel, Brot; nonveg
# Mains | Hauptgerichte
Fish and chips | Fish and Chips; 15.90; Cod, tartare sauce | Kabeljau, Remoulade; nonveg, popular
Grilled sea bass | Gegrillter Wolfsbarsch; 24.90; Whole fish, herbs, potatoes | Ganzer Fisch, Kräuter, Kartoffeln; nonveg
Mussels in white wine | Muscheln in Weißwein; 17.90; nonveg
Lobster roll; 26.90; Brioche, lemon mayo | Brioche, Zitronenmayo; nonveg, new
# Sides | Beilagen
Green salad | Grüner Salat; 4.90; vegan
Buttered potatoes | Butterkartoffeln; 4.50; veg`),
  kind('chicken-shops', 'Fried chicken shop', '🍗', '#DC2626', 'comic', 8, ['Crispy Coop', 'Knusperhuhn'],
    ['Buttermilk chicken, double-dipped and fried to order. Pick your heat.', 'In Buttermilch eingelegtes Hähnchen, doppelt paniert und frisch frittiert. Du wählst die Schärfe.'],
    ['a free chicken box', 'eine Chicken Box gratis'], `
# Chicken | Hähnchen
Tenders, 4 pieces | Tenders, 4 Stück; 8.90; One dip included | Mit einem Dip; nonveg, popular
Hot wings, 8 pieces | Hot Wings, 8 Stück; 9.90; Blue cheese dip | Blauschimmel-Dip; nonveg, hot, popular
Bucket for two | Eimer für zwei; 19.90; 10 mixed pieces and fries | 10 gemischte Stücke und Pommes; nonveg
# Burgers and wraps | Burger und Wraps
Buttermilk burger | Buttermilch-Burger; 9.90; Slaw and pickles | Krautsalat und Gurken; nonveg
Nashville hot burger | Nashville-Hot-Burger; 10.90; nonveg, hot, new
Crispy cauliflower wrap | Wrap mit knusprigem Blumenkohl; 8.90; vegan, mild
# Sides | Beilagen
Seasoned fries | Gewürzpommes; 3.90; vegan
Coleslaw | Krautsalat; 2.90; veg
Garlic dip | Knoblauchdip; 1.00; veg`),
  kind('vegan-restaurants', 'Vegan restaurant', '🥗', '#15803D', 'wildflower', 8, ['Green Fork', 'Grüne Gabel'],
    ['Plants only, plenty of flavour. Bowls, burgers and cakes made from scratch.', 'Nur Pflanzen, viel Geschmack. Bowls, Burger und Kuchen, alles selbst gemacht.'],
    ['a free bowl', 'eine Bowl gratis'], `
# Bowls
Buddha bowl; 12.90; Quinoa, sweet potato, tahini | Quinoa, Süßkartoffel, Tahini; vegan, popular
Peanut tofu bowl | Erdnuss-Tofu-Bowl; 12.90; Rice, edamame, mango | Reis, Edamame, Mango; vegan, mild
Roasted beet salad | Salat mit gerösteter Bete; 10.90; Walnuts, orange | Walnüsse, Orange; vegan
# Warm
Lentil bolognese | Linsenbolognese; 12.50; vegan
Black bean burger | Schwarze-Bohnen-Burger; 12.90; Potato wedges | Kartoffelecken; vegan, popular
Soup of the day | Tagessuppe; 6.50; Sourdough bread | Sauerteigbrot; vegan
# Sweet and drinks | Süßes und Getränke
Raw cheesecake | Roher Käsekuchen; 5.50; Cashew and berries | Cashew und Beeren; vegan, new
Oat flat white | Hafer-Flat-White; 3.90; vegan
Ginger shot | Ingwer-Shot; 2.90; vegan`),
  kind('poke-bars', 'Poke bowl bar', '🥑', '#0E7490', 'aura', 8, ['Aloha Poke', 'Aloha Poke'],
    ['Build your own bowl with fresh fish, crunchy vegetables and our own sauces.', 'Stell dir deine Bowl zusammen: frischer Fisch, knackiges Gemüse und eigene Soßen.'],
    ['a free poke bowl', 'eine Poke Bowl gratis'], `
# Bowls
Salmon classic | Lachs-Klassiker; 13.90; Avocado, edamame, mango, soy | Avocado, Edamame, Mango, Soja; nonveg, popular
Spicy tuna | Scharfer Thunfisch; 14.90; Sriracha mayo, cucumber, sesame | Sriracha-Mayo, Gurke, Sesam; nonveg, medium, popular
Teriyaki chicken | Teriyaki-Hähnchen; 12.90; Pineapple, carrots | Ananas, Karotten; nonveg
Crispy tofu | Knuspriger Tofu; 11.90; Red cabbage, peanuts | Rotkohl, Erdnüsse; vegan
# Extras
Extra avocado | Extra Avocado; 2.00; vegan
Wakame salad | Wakame-Salat; 4.50; vegan
# Drinks | Getränke
Homemade iced tea | Hausgemachter Eistee; 3.90; vegan
Coconut water | Kokoswasser; 3.90; vegan, new`),
  kind('salad-bars', 'Salad and healthy food bar', '🥬', '#3F7D20', 'greenhouse', 8, ['Leaf & Grain', 'Blatt & Korn'],
    ['Big salads and warm grain bowls, chopped to order for a lunch that keeps you going.', 'Große Salate und warme Getreide-Bowls, frisch geschnitten, für ein Mittagessen mit Energie.'],
    ['a free salad', 'einen Salat gratis'], `
# Salads | Salate
Chicken Caesar | Caesar mit Hähnchen; 11.90; Romaine, parmesan, croutons | Romana, Parmesan, Croutons; nonveg, popular
Greek feta | Griechisch mit Feta; 10.50; Olives, cucumber, tomato | Oliven, Gurke, Tomate; veg
Roasted pumpkin | Gerösteter Kürbis; 10.90; Spinach, seeds, balsamic | Spinat, Kerne, Balsamico; vegan, new
# Warm bowls | Warme Bowls
Chicken and quinoa | Hähnchen und Quinoa; 12.90; Broccoli, herb dressing | Brokkoli, Kräuterdressing; nonveg, popular
Falafel and hummus | Falafel und Hummus; 11.50; Bulgur, pickles | Bulgur, Eingelegtes; vegan
# Extras
Soup of the day | Tagessuppe; 5.50; vegan
Green juice | Grüner Saft; 5.50; Apple, spinach, ginger | Apfel, Spinat, Ingwer; vegan
Energy ball | Energiekugel; 2.50; Dates and cocoa | Datteln und Kakao; vegan`),
  kind('sandwich-shops', 'Sandwich and bagel shop', '🥪', '#CA8A04', 'menuboard', 8, ['Stacked', 'Belegt & Gut'],
    ['Bagels, subs and toasties stacked high and made while you wait.', 'Bagels, Baguettes und Toasts, hoch belegt und frisch vor deinen Augen gemacht.'],
    ['a free sandwich', 'ein Sandwich gratis'], `
# Bagels
Smoked salmon bagel | Bagel mit Räucherlachs; 9.50; Cream cheese, capers, dill | Frischkäse, Kapern, Dill; nonveg, popular
Avocado and egg bagel | Bagel mit Avocado und Ei; 8.50; Chilli flakes | Chiliflocken; veg, mild
Hummus bagel | Hummus-Bagel; 7.50; Roasted peppers | Geröstete Paprika; vegan
# Sandwiches
Pastrami on rye | Pastrami auf Roggenbrot; 11.90; Mustard, pickles, Swiss cheese | Senf, Gurken, Schweizer Käse; nonveg, popular
Club sandwich | Club-Sandwich; 10.90; Chicken, bacon, tomato | Hähnchen, Bacon, Tomate; nonveg
Caprese ciabatta | Ciabatta Caprese; 8.50; Mozzarella, tomato, pesto | Mozzarella, Tomate, Pesto; veg
Grilled cheese | Käsetoast; 7.50; Three cheeses | Drei Käsesorten; veg, new
# Drinks | Getränke
Filter coffee | Filterkaffee; 2.80; vegan
Fresh orange juice | Frischer Orangensaft; 4.20; vegan`),
  kind('brunch-cafes', 'Brunch café', '🍳', '#D97706', 'morningpost', 8, ['Sunny Side', 'Sonnenseite'],
    ['Pancakes, eggs your way and bottomless coffee. Brunch all day, every day.', 'Pancakes, Eier nach Wunsch und Kaffee satt. Brunch den ganzen Tag, jeden Tag.'],
    ['a free breakfast', 'ein Frühstück gratis'], `
# Eggs | Eier
Eggs Benedict; 12.90; Ham, hollandaise, muffin | Schinken, Hollandaise, Muffin; nonveg, popular
Shakshuka; 11.90; Eggs in spiced tomato sauce, bread | Eier in würziger Tomatensoße, Brot; veg, medium
Avocado toast with egg | Avocadobrot mit Ei; 10.90; Sourdough, feta, chilli | Sauerteig, Feta, Chili; veg, mild, popular
# Sweet | Süß
Blueberry pancakes | Blaubeer-Pancakes; 10.90; Maple syrup, butter | Ahornsirup, Butter; veg, popular
French toast; 10.50; Berries, mascarpone | Beeren, Mascarpone; veg
Granola bowl | Granola-Bowl; 8.50; Yoghurt, seasonal fruit | Joghurt, Obst der Saison; veg
# Drinks | Getränke
Flat white | Flat White; 3.80; veg
Fresh orange juice | Frischer Orangensaft; 4.50; vegan
Mimosa; 7.50; Orange juice and sparkling wine | Orangensaft und Sekt; new`),
];

export const CAFE_KINDS: DemoCategory[] = [
  kind('modern-pastry-cafes', 'Café with modern pastries', '🍰', '#7C3A57', 'patisserie', 8, ['Atelier Sucré', 'Atelier Sucré'],
    ['Mirror glazes, layered mousse cakes and filled cube croissants, made in small batches with great coffee.', 'Spiegelglasuren, geschichtete Mousse-Törtchen und gefüllte Würfel-Croissants in kleinen Mengen, dazu richtig guter Kaffee.'],
    ['a free pastry', 'ein Törtchen gratis'], `
# Pastries | Feingebäck
Pistachio cube croissant | Pistazien-Würfelcroissant; 6.50; Filled with pistachio cream | Gefüllt mit Pistaziencreme; veg, popular
Raspberry mirror mousse | Himbeer-Mousse mit Spiegelglasur; 7.20; White chocolate, almond sponge | Weiße Schokolade, Mandelbiskuit; nonveg, popular
Yuzu tart | Yuzu-Tarte; 6.90; Torched meringue | Abgeflämmtes Baiser; veg
Salted caramel éclair | Éclair mit Salzkaramell; 5.90; veg
Matcha roll cake | Matcha-Rolle; 5.80; veg, new
# Coffee and tea | Kaffee und Tee
Flat white | Flat White; 3.90; Our own roast | Eigene Röstung; veg
Einspänner; 4.80; Espresso with cold cream | Espresso mit kalter Sahne; veg
Iced strawberry latte | Eis-Latte mit Erdbeere; 5.50; veg, new`),
  kind('croissant-cafes', 'Café with croissants', '🥐', '#8A5A2B', 'crema', 8, ['Café Beurre', 'Café Beurre'],
    ['Butter croissants out of the oven from 7 am and coffee the way you like it.', 'Buttercroissants ab 7 Uhr frisch aus dem Ofen und Kaffee, wie du ihn magst.'],
    ['a free coffee and croissant', 'einen Kaffee und ein Croissant gratis'], `
# Croissants
Butter croissant | Buttercroissant; 2.40; Baked this morning | Heute Morgen gebacken; veg, popular
Almond croissant | Mandelcroissant; 3.60; veg
Pain au chocolat; 2.90; veg
Ham and cheese croissant | Croissant mit Schinken und Käse; 4.90; Served warm | Warm serviert; nonveg
# Coffee | Kaffee
Cappuccino; 3.40; veg, popular
Café au lait; 3.60; In a big bowl | In der großen Schale; veg
Espresso; 2.20; vegan
# Breakfast | Frühstück
French breakfast | Französisches Frühstück; 7.90; Croissant, jam, butter, coffee, juice | Croissant, Marmelade, Butter, Kaffee, Saft; veg, popular
Scrambled eggs on toast | Rührei auf Toast; 7.50; veg`),
  kind('coffee-roasters', 'Coffee roastery', '🫘', '#3B2A20', 'chalkboard', 8, ['Drum & Bean', 'Rösttrommel'],
    ['Beans from small farms, roasted here every week. Drink in or take a bag home.', 'Bohnen von kleinen Farmen, jede Woche hier geröstet. Trink ihn hier oder nimm eine Tüte mit.'],
    ['a free coffee', 'einen Kaffee gratis'], `
# Espresso bar | Espressobar
Espresso; 2.50; Chocolate, hazelnut | Schokolade, Haselnuss; vegan
Flat white | Flat White; 3.80; veg, popular
Cortado; 3.40; veg
# Filter
V60 pour-over | V60-Handfilter; 4.50; Changing single origins | Wechselnde Einzelsorten; vegan, popular
Cold brew; 4.20; Steeped for 18 hours | 18 Stunden gezogen; vegan
Tasting flight | Probierset; 9.50; Three coffees side by side | Drei Kaffees nebeneinander; vegan, new
# Beans to take home | Bohnen für zu Hause
House espresso, 250 g | Hausespresso, 250 g; 9.90; vegan
Ethiopia filter, 250 g | Äthiopien Filter, 250 g; 12.90; Blueberry, jasmine | Blaubeere, Jasmin; vegan`),
  kind('tea-shops', 'Tea shop', '🫖', '#5B7042', 'heritage', 8, ['The Tea Room', 'Teestube'],
    ['Over 60 loose teas, scones and time to sit down. We\'re happy to help you find your blend.', 'Über 60 lose Teesorten, Scones und Zeit zum Hinsetzen. Wir helfen dir gern, deine Mischung zu finden.'],
    ['a free pot of tea', 'ein Kännchen Tee gratis'], `
# By the pot | Im Kännchen
Darjeeling first flush | Darjeeling First Flush; 5.90; Light and flowery | Leicht und blumig; vegan, popular
Earl Grey; 5.50; Bergamot | Bergamotte; vegan
Sencha; 5.90; Fresh Japanese green tea | Frischer japanischer Grüntee; vegan
Fresh mint tea | Frischer Minztee; 4.90; vegan
Masala chai; 5.50; Cooked with milk and spices | Mit Milch und Gewürzen gekocht; veg, mild, popular
# With your tea | Zum Tee
Scone with clotted cream | Scone mit Clotted Cream; 4.90; Strawberry jam | Erdbeermarmelade; veg
Lemon cake | Zitronenkuchen; 3.90; veg
Afternoon tea for two | Afternoon Tea für zwei; 32.00; Sandwiches, scones, cakes | Sandwiches, Scones, Kuchen; nonveg, new
# To take home | Für zu Hause
House blend, 100 g | Hausmischung, 100 g; 7.90; vegan`),
  kind('bubble-tea-shops', 'Bubble tea shop', '🧋', '#8B5CF6', 'candy', 8, ['Boba Bloom', 'Boba Bloom'],
    ['Fresh brewed tea, real fruit and chewy pearls. Choose your sugar, ice and toppings.', 'Frisch gebrühter Tee, echte Früchte und zarte Perlen. Zucker, Eis und Toppings bestimmst du.'],
    ['a free bubble tea', 'einen Bubble Tea gratis'], `
# Milk tea | Milchtee
Classic milk tea | Klassischer Milchtee; 5.50; Black tea, tapioca pearls | Schwarztee, Tapiokaperlen; veg, popular
Brown sugar boba | Brown-Sugar-Boba; 6.20; Fresh milk, caramel stripes | Frische Milch, Karamellstreifen; veg, popular
Taro milk tea | Taro-Milchtee; 5.90; veg
Matcha latte with pearls | Matcha Latte mit Perlen; 6.20; veg
# Fruit tea | Fruchttee
Mango green tea | Mango-Grüntee; 5.70; Popping boba | Platzende Perlen; vegan
Passion fruit tea | Maracuja-Tee; 5.70; Basil seeds | Basilikumsamen; vegan
Peach oolong | Pfirsich-Oolong; 5.70; vegan, new
# Toppings
Tapioca pearls | Tapiokaperlen; 0.80; vegan
Cheese foam | Käseschaum; 1.20; veg`),
  kind('matcha-bars', 'Matcha bar', '🍵', '#4D7C3A', 'matcha', 8, ['Midori Matcha', 'Midori Matcha'],
    ['Ceremonial matcha from Uji, whisked by hand. Lattes, soft serve and cakes.', 'Zeremonieller Matcha aus Uji, von Hand aufgeschlagen. Lattes, Softeis und Kuchen.'],
    ['a free matcha latte', 'einen Matcha Latte gratis'], `
# Matcha
Matcha latte | Matcha Latte; 5.50; Hot or iced | Heiß oder auf Eis; veg, popular
Iced strawberry matcha | Eis-Matcha mit Erdbeere; 6.50; Fresh strawberry purée | Frisches Erdbeerpüree; veg, popular
Usucha; 5.90; Pure matcha, whisked with water | Reiner Matcha, mit Wasser aufgeschlagen; vegan
Coconut matcha cloud | Kokos-Matcha-Cloud; 6.50; Coconut water, matcha foam | Kokoswasser, Matchaschaum; vegan, new
Hojicha latte | Hojicha Latte; 5.50; Roasted green tea | Gerösteter Grüntee; veg
# Sweet | Süß
Matcha soft serve | Matcha-Softeis; 4.90; veg
Matcha cookie | Matcha-Cookie; 3.50; White chocolate | Weiße Schokolade; veg
Matcha tiramisu | Matcha-Tiramisu; 6.90; veg`),
  kind('juice-bars', 'Juice and smoothie bar', '🥤', '#EA580C', 'swatches', 8, ['Squeeze', 'Saftladen'],
    ['Fruit and vegetables pressed while you watch. No added sugar, no shortcuts.', 'Obst und Gemüse, vor deinen Augen gepresst. Ohne Zuckerzusatz, ohne Abkürzungen.'],
    ['a free smoothie', 'einen Smoothie gratis'], `
# Smoothies
Berry blast | Beerenmix; 5.90; Strawberry, blueberry, banana | Erdbeere, Blaubeere, Banane; vegan, popular
Green power | Grüne Kraft; 6.20; Spinach, apple, avocado | Spinat, Apfel, Avocado; vegan
Mango sunrise | Mango Sunrise; 5.90; Mango, orange, passion fruit | Mango, Orange, Maracuja; vegan, popular
# Fresh juice | Frisch gepresst
Orange; 4.50; vegan
Carrot, apple, ginger | Karotte, Apfel, Ingwer; 4.90; vegan
Beetroot and berry | Rote Bete und Beeren; 5.20; vegan, new
# Bowls and shots | Bowls und Shots
Açaí bowl; 9.50; Granola, banana, coconut | Granola, Banane, Kokos; vegan, popular
Ginger shot | Ingwer-Shot; 2.90; vegan, medium`),
  kind('donut-shops', 'Donut shop', '🍩', '#DB2777', 'sprinkles', 8, ['Dough Joe', 'Donut Laden'],
    ['Fluffy donuts, fried in the morning and glazed by hand. New flavours every week.', 'Fluffige Donuts, morgens frisch gebacken und von Hand glasiert. Jede Woche neue Sorten.'],
    ['a free donut', 'einen Donut gratis'], `
# Donuts
Classic glazed | Klassisch glasiert; 2.50; veg, popular
Chocolate sprinkles | Schoko mit Streuseln; 3.20; veg, popular
Boston cream; 3.90; Vanilla custard, chocolate | Vanillecreme, Schokolade; veg
Raspberry filled | Himbeerfüllung; 3.70; veg
Lotus biscuit | Karamellkeks; 3.90; veg, new
Cinnamon sugar | Zimt und Zucker; 2.80; vegan
# Boxes | Boxen
Box of 6 | 6er-Box; 16.00; Your choice | Freie Auswahl; veg
# Drinks | Getränke
Filter coffee | Filterkaffee; 2.60; vegan
Hot chocolate | Heiße Schokolade; 3.90; veg`),
  kind('cake-shops', 'Cake and cupcake shop', '🧁', '#BE185D', 'cakebox', 6, ['Sugar & Crumb', 'Zuckerstück'],
    ['Cupcakes from the counter and celebration cakes to order.', 'Cupcakes aus der Theke und Festtagstorten auf Bestellung.'],
    ['a free cupcake', 'einen Cupcake gratis'], `
# Cupcakes
Red velvet | Red Velvet; 3.90; Cream cheese frosting | Frischkäse-Topping; veg, popular
Vanilla bean | Vanille; 3.60; veg
Chocolate fudge | Schoko-Fudge; 3.90; veg, popular
Lemon and blueberry | Zitrone-Blaubeere; 3.90; veg, new
# Cakes | Torten
Slice of the day | Stück des Tages; 4.80; veg
Birthday cake | Geburtstagstorte; 45.00; Serves 12, with a name | Für 12 Personen, mit Namen; veg
Wedding cake tasting | Hochzeitstorten-Verkostung; 25.00; Five flavours for two | Fünf Sorten für zwei; veg
# Drinks | Getränke
Cappuccino; 3.40; veg
Pot of tea | Kännchen Tee; 4.20; vegan`),
  kind('crepe-waffle-shops', 'Crêpe and waffle shop', '🧇', '#B7791F', 'gelato', 8, ['Crêpe Corner', 'Waffelglück'],
    ['Thin crêpes and crisp Belgian waffles, made in front of you with toppings you choose.', 'Hauchdünne Crêpes und knusprige belgische Waffeln, frisch vor dir gemacht, mit Toppings nach Wahl.'],
    ['a free crêpe', 'eine Crêpe gratis'], `
# Sweet crêpes | Süße Crêpes
Sugar and lemon | Zucker und Zitrone; 3.90; veg
Chocolate hazelnut and banana | Nuss-Nougat und Banane; 5.50; veg, popular
Strawberries and cream | Erdbeeren mit Sahne; 5.90; veg
# Savoury | Herzhaft
Ham, cheese and egg | Schinken, Käse und Ei; 7.50; Buckwheat galette | Buchweizen-Galette; nonveg, popular
Goat's cheese and honey | Ziegenkäse und Honig; 7.50; Rocket, walnuts | Rucola, Walnüsse; veg
# Waffles | Waffeln
Belgian waffle | Belgische Waffel; 4.50; Icing sugar | Puderzucker; veg
Waffle with ice cream | Waffel mit Eis; 6.90; Hot cherries, cream | Heiße Kirschen, Sahne; veg, popular
Bubble waffle | Bubble Waffle; 6.90; Filled with fruit | Mit Obst gefüllt; veg, new`),
  kind('frozen-yogurt-shops', 'Frozen yogurt shop', '🍧', '#0891B2', 'softserve', 8, ['Frozen Swirl', 'Frozen Swirl'],
    ['Creamy frozen yogurt and a counter full of toppings. Light, cold and just how you like it.', 'Cremiger Frozen Yogurt und eine Theke voller Toppings. Leicht, kalt und genau nach deinem Geschmack.'],
    ['a free frozen yogurt', 'einen Frozen Yogurt gratis'], `
# Cups | Becher
Small, 1 topping | Klein, 1 Topping; 3.90; veg
Medium, 3 toppings | Mittel, 3 Toppings; 5.50; veg, popular
Large, 5 toppings | Groß, 5 Toppings; 7.20; veg
# Favourites | Lieblinge
Berry dream | Beerentraum; 6.50; Fresh berries, white chocolate | Frische Beeren, weiße Schokolade; veg, popular
Tropical | Tropisch; 6.50; Mango, kiwi, coconut | Mango, Kiwi, Kokos; veg
Cookie crunch | Keks-Crunch; 6.50; Chocolate cookies, caramel | Schokokekse, Karamell; veg, new
# More | Mehr
Yogurt smoothie | Joghurt-Smoothie; 5.20; veg
Vegan coconut swirl | Veganer Kokos-Swirl; 5.90; vegan`),
  kind('chocolate-shops', 'Chocolate shop', '🍫', '#4A2314', 'dolcevita', 6, ['Cocoa & Co', 'Kakao & Co'],
    ['Pralines, truffles and bars made by hand in our open workshop.', 'Pralinen, Trüffel und Tafeln, von Hand gemacht in unserer offenen Werkstatt.'],
    ['a free box of pralines', 'eine Schachtel Pralinen gratis'], `
# Pralines | Pralinen
Praline, single | Praline, einzeln; 1.60; Choose from 24 | 24 Sorten zur Wahl; veg
Box of 9 | 9er-Schachtel; 14.50; veg, popular
Champagne truffles | Champagnertrüffel; 12.90; 100 g; veg
# Bars | Tafeln
Dark 72%, Peru | Zartbitter 72 %, Peru; 6.90; vegan, popular
Milk with hazelnuts | Vollmilch mit Haselnüssen; 6.50; veg
Ruby with raspberry | Ruby mit Himbeere; 7.20; veg, new
# To drink | Zum Trinken
Hot chocolate | Heiße Schokolade; 4.90; Melted dark chocolate, cream | Geschmolzene Zartbitterschokolade, Sahne; veg, popular
Chocolate workshop | Schokoladenkurs; 49.00; Two hours, per person | Zwei Stunden, pro Person`),
  kind('delis', 'Cheese and deli shop', '🧀', '#A16207', 'typewriter', 8, ['The Larder', 'Feinkost Keller'],
    ['Cheese cut from the wheel, cured meats and olives. Boards for tonight, gifts for tomorrow.', 'Käse frisch vom Laib, Schinken und Oliven. Platten für heute Abend, Geschenke für morgen.'],
    ['a free cheese board', 'eine Käseplatte gratis'], `
# At the counter | An der Theke
Alpine cheese, 100 g | Bergkäse, 100 g; 3.90; Aged 12 months | 12 Monate gereift; veg, popular
Brie de Meaux, 100 g; 3.60; veg
Prosciutto, 100 g; 5.20; nonveg, popular
Marinated olives, 100 g | Marinierte Oliven, 100 g; 2.60; vegan
# Boards | Platten
Cheese board for two | Käseplatte für zwei; 18.90; Five cheeses, chutney, bread | Fünf Käse, Chutney, Brot; veg, popular
Mixed board | Gemischte Platte; 21.90; Cheese, ham, salami, pickles | Käse, Schinken, Salami, Eingelegtes; nonveg
# To go | Zum Mitnehmen
Ham and brie baguette | Baguette mit Schinken und Brie; 6.90; nonveg
Gift basket | Geschenkkorb; 39.00; Packed to order | Nach Wunsch gepackt; new`),
  kind('wine-bars', 'Wine bar', '🍷', '#6B1D36', 'tasting', 6, ['Cork & Vine', 'Korken & Rebe'],
    ['Forty wines by the glass, small plates and people who love to pour.', 'Vierzig offene Weine, kleine Teller und Leute, die gern einschenken.'],
    ['a free small plate', 'einen kleinen Teller gratis'], `
# By the glass, 0.1 l | Offen, 0,1 l
Riesling, Mosel; 5.50; Dry, green apple | Trocken, grüner Apfel; popular
Grüner Veltliner; 5.20; Pepper and citrus | Pfeffer und Zitrus
Pinot noir, Baden | Spätburgunder, Baden; 6.50; Cherry, soft tannins | Kirsche, weiche Tannine; popular
Orange wine | Orange Wine; 7.20; Unfiltered | Unfiltriert; new
Wine flight | Weinprobe; 14.90; Four glasses to compare | Vier Gläser zum Vergleichen
# Small plates | Kleine Teller
Cheese board | Käseplatte; 14.50; veg, popular
Burrata with peach | Burrata mit Pfirsich; 11.90; veg
Beef carpaccio | Rindercarpaccio; 13.90; nonveg
Warm olives | Warme Oliven; 5.50; vegan`),
  kind('cocktail-bars', 'Cocktail bar', '🍸', '#1E1B4B', 'night', 6, ['Velvet Hour', 'Blaue Stunde'],
    ['Classics done right and a menu that changes with the seasons. Open late.', 'Klassiker, wie sie sein sollen, und eine Karte, die mit den Jahreszeiten wechselt. Bis spät geöffnet.'],
    ['a free alcohol-free cocktail', 'einen alkoholfreien Cocktail gratis'], `
# Classics | Klassiker
Negroni; 11.50; Gin, Campari, vermouth | Gin, Campari, Wermut; popular
Espresso martini | Espresso Martini; 12.50; Vodka, coffee liqueur | Wodka, Kaffeelikör; popular
Whisky sour; 12.00; Bourbon, lemon, egg white | Bourbon, Zitrone, Eiweiß
# House drinks | Hauskreationen
Velvet Hour | Blaue Stunde; 13.50; Gin, violet, lemon, bubbles | Gin, Veilchen, Zitrone, Sekt; new
Smoked old fashioned | Geräucherter Old Fashioned; 14.00; Smoked at your table | Am Tisch geräuchert
# Alcohol-free | Alkoholfrei
Garden spritz | Garten-Spritz; 8.50; Cucumber, elderflower, tonic | Gurke, Holunder, Tonic; vegan, popular
# Snacks
Smoked almonds | Rauchmandeln; 4.50; vegan
Truffle crisps | Trüffelchips; 5.50; veg`),
  kind('pubs', 'Pub and beer bar', '🍺', '#92400E', 'barberpole', 8, ['The Tap Room', 'Zapfhahn'],
    ['Twelve beers on tap, honest pub food and quiz night on Tuesdays.', 'Zwölf Biere vom Fass, ehrliches Kneipenessen und dienstags Quizabend.'],
    ['a free burger', 'einen Burger gratis'], `
# On tap, 0.4 l | Vom Fass, 0,4 l
House lager | Hauspils; 4.50; popular
Pale ale; 5.20; Citrus and pine | Zitrus und Kiefer; popular
Stout; 5.50; Coffee and cocoa | Kaffee und Kakao
Alcohol-free wheat beer | Alkoholfreies Weizen; 4.20; vegan
# Food | Essen
Pub burger | Pub-Burger; 13.50; Cheddar, bacon, fries | Cheddar, Bacon, Pommes; nonveg, popular
Fish and chips | Fish and Chips; 14.90; Mushy peas | Erbsenpüree; nonveg
Chilli cheese fries | Chili-Cheese-Fries; 7.90; nonveg, medium
Mushroom pie | Pilzpastete; 12.90; Mash and gravy | Püree und Soße; veg, new
Pretzel with mustard | Brezel mit Senf; 3.90; vegan`),
];

export const SERVICE_KINDS: DemoCategory[] = [
  kind('barbershops', 'Barbershop', '💈', '#1F2937', 'barberpole', 6, ['Sharp & Son', 'Scharf & Sohn'],
    ['Fades, classic cuts and hot towel shaves. Walk in or book a chair.', 'Fades, klassische Schnitte und Rasuren mit heißem Handtuch. Ohne Termin oder mit Reservierung.'],
    ['a free beard trim', 'einen Bartschnitt gratis'], `
# Hair | Haare
Haircut | Haarschnitt; 28.00; Wash, cut and styling | Waschen, Schneiden, Styling; popular
Skin fade; 32.00; popular
Kids' cut | Kinderhaarschnitt; 18.00; Up to 12 years | Bis 12 Jahre
# Beard | Bart
Beard trim | Bart trimmen; 16.00; Shape and oil | Form und Öl
Hot towel shave | Nassrasur mit heißem Handtuch; 26.00; Open razor | Mit dem Rasiermesser
Cut and beard | Haare und Bart; 42.00; popular
Nose and ear wax | Nasen- und Ohrenwachs; 8.00; new`, true),
  kind('spas', 'Massage and spa', '💆', '#5F7A6B', 'herbarium', 6, ['Still Water Spa', 'Ruhepol'],
    ['Massages, facials and an hour that belongs to you.', 'Massagen, Gesichtsbehandlungen und eine Stunde nur für dich.'],
    ['a free 30-minute massage', 'eine 30-Minuten-Massage gratis'], `
# Massages | Massagen
Relaxing massage, 60 min | Entspannungsmassage, 60 Min.; 69.00; Warm oil, gentle pressure | Warmes Öl, sanfter Druck; popular
Deep tissue, 60 min | Tiefengewebsmassage, 60 Min.; 79.00; For tight backs and shoulders | Für verspannte Rücken und Schultern
Hot stone, 75 min | Hot Stone, 75 Min.; 89.00; popular
Back and neck, 30 min | Rücken und Nacken, 30 Min.; 39.00
# Face and body | Gesicht und Körper
Classic facial | Klassische Gesichtsbehandlung; 65.00; Cleansing, mask, massage | Reinigung, Maske, Massage
Body scrub | Körperpeeling; 49.00; Sea salt and oil | Meersalz und Öl; new
Spa day for two | Wellnesstag für zwei; 199.00; Massage, sauna, tea | Massage, Sauna, Tee`, true),
  kind('beauty-studios', 'Beauty and lash studio', '💄', '#B0567A', 'coquette', 6, ['Glow Studio', 'Glow Studio'],
    ['Lashes, brows, make-up and skin care that looks like you, only rested.', 'Wimpern, Brauen, Make-up und Hautpflege, die nach dir aussieht, nur ausgeschlafen.'],
    ['a free brow shaping', 'ein Augenbrauenstyling gratis'], `
# Lashes and brows | Wimpern und Brauen
Lash lift | Wimpernlifting; 55.00; Lasts six to eight weeks | Hält sechs bis acht Wochen; popular
Classic lash extensions | Klassische Wimpernverlängerung; 89.00; popular
Brow lamination | Brauenlaminierung; 45.00; new
Brow shaping and tint | Brauen formen und färben; 25.00
# Skin and make-up | Haut und Make-up
Glow facial | Glow-Gesichtsbehandlung; 69.00; Peel, serum, mask | Peeling, Serum, Maske
Evening make-up | Abend-Make-up; 59.00
Bridal make-up | Braut-Make-up; 149.00; With a trial | Mit Probetermin`, true),
  kind('fitness-studios', 'Gym and yoga studio', '🧘', '#0F766E', 'varsity', 10, ['Move Studio', 'Studio Bewegt'],
    ['Yoga, strength and small group classes for every level. Your first visit is on us.', 'Yoga, Kraft und Kurse in kleinen Gruppen für jedes Level. Dein erster Besuch geht auf uns.'],
    ['a free class', 'einen Kurs gratis'], `
# Classes | Kurse
Vinyasa yoga | Vinyasa-Yoga; 16.00; 60 minutes, all levels | 60 Minuten, alle Level; popular
Strength and conditioning | Kraft und Kondition; 18.00; Up to 10 people | Bis 10 Personen; popular
Reformer Pilates; 25.00; 50 minutes | 50 Minuten; new
Slow yoga | Sanftes Yoga; 16.00; Stretch and breathe | Dehnen und Atmen
# Passes | Karten
10-class card | 10er-Karte; 139.00; Valid for six months | Sechs Monate gültig
Monthly pass | Monatskarte; 79.00; All classes | Alle Kurse
Personal training, 60 min | Personal Training, 60 Min.; 75.00`, true),
  kind('car-washes', 'Car wash and detailing', '🚗', '#1D4ED8', 'drivein', 6, ['Shine Garage', 'Glanzwerk'],
    ['Hand wash, interior cleaning and polish. In dirty, out shining.', 'Handwäsche, Innenreinigung und Politur. Schmutzig rein, glänzend raus.'],
    ['a free hand wash', 'eine Handwäsche gratis'], `
# Outside | Außen
Hand wash | Handwäsche; 25.00; Foam, rinse, hand dry | Schaum, Spülen, Trocknen von Hand; popular
Wash and wax | Wäsche und Wachs; 45.00; popular
Wheels and rims | Felgenreinigung; 20.00
# Inside | Innen
Interior clean | Innenreinigung; 49.00; Vacuum, windows, dashboard | Saugen, Scheiben, Armaturen
Seat deep clean | Tiefenreinigung der Sitze; 79.00
# Detailing | Aufbereitung
Full detail | Komplettaufbereitung; 189.00; Inside and out, half a day | Innen und außen, ein halber Tag; popular
Ceramic coating | Keramikversiegelung; 399.00; Protects for up to three years | Schützt bis zu drei Jahre; new`, true),
  kind('pet-shops', 'Pet shop', '🐾', '#CA6702', 'pawprint', 8, ['Paws & Claws', 'Pfote & Kralle'],
    ['Good food, sturdy toys and honest advice for dogs, cats and small pets.', 'Gutes Futter, robustes Spielzeug und ehrliche Beratung für Hund, Katze und Kleintier.'],
    ['a free bag of treats', 'eine Tüte Leckerlis gratis'], `
# Dogs | Hunde
Dry food, 2 kg | Trockenfutter, 2 kg; 18.90; Chicken and rice | Huhn und Reis; popular
Chew toy | Kauspielzeug; 9.90
Training treats | Trainingsleckerlis; 4.50; popular
# Cats | Katzen
Wet food, 6 cans | Nassfutter, 6 Dosen; 9.90
Scratching post | Kratzbaum; 39.00; 70 cm
Catnip mouse | Katzenminze-Maus; 5.50; new
# Services | Service
Nail trim | Krallen schneiden; 12.00; No appointment | Ohne Termin
Nutrition advice | Futterberatung; 0.00; Free of charge | Kostenlos`, true),
];
