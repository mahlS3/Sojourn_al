/**
 * Journal posts: guides, how-tos and trip stories in the Sojournal voice.
 * Each post is plain data, so adding one means adding an entry here and a cover
 * picture in public/images/journal/ (1200 × 630, made by scripts/make-journal-covers.py).
 *
 * Inline text understands two things: [words](/a/link) and **bold**.
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "img"; src: string; alt: string; caption?: string }
  | { type: "tip"; text: string };

export type Post = {
  slug: string;
  title: string;
  description: string; // the search result snippet, about 150 characters
  kicker: string; // the small handwritten line above the title
  category: "Trip story" | "How-to" | "Guide";
  published: string; // ISO date
  minutes: number;
  photo: string; // the hero photo on the page
  photoAlt: string;
  cover: string; // the 1200 × 630 link preview
  keywords: string[];
  body: Block[];
};

const S = "/images/story";

export const posts: Post[] = [
  {
    slug: "bangkok-in-ten-days",
    title: "Bangkok in ten days: what I ate, where I got lost, and the boat home in the dark",
    description:
      "A ten-day Bangkok trip told the honest way: night markets, a missed last ferry from Koh Larn, kra pao at midnight and the pages that came out of it.",
    kicker: "trip story",
    category: "Trip story",
    published: "2026-12-14",
    minutes: 7,
    photo: `${S}/bangkok-sunrise.jpg`,
    photoAlt: "The sun going down behind Bangkok's towers, seen from a rooftop",
    cover: "/images/journal/bangkok-in-ten-days.jpg",
    keywords: ["Bangkok travel journal", "Bangkok trip story", "Koh Larn", "Bangkok night market", "travel scrapbook"],
    body: [
      { type: "p", text: "Bangkok doesn't ease you in. You land, the air hits you like a wet towel, and within an hour someone is handing you something grilled on a stick. You eat it. That's the deal. Ten days later you fly home at one in the morning with a phone full of photos and a head full of things you'll forget by Tuesday unless you write them down." },
      { type: "p", text: "This is the trip that started Sojournal. Not the highlights reel. The actual trip." },
      { type: "h2", text: "Days 1 to 3: shrines, malls and the first night market" },
      { type: "p", text: "Day one was the Erawan Shrine, all incense and marigolds and traffic roaring past like none of it was happening, then CentralWorld, because jet lag makes you do strange things in air conditioning. Day two went sideways in the best way: the riverside, Song Wat Road, the old warehouses turned into shops and cafés, a ferry to ICONSIAM and a tourist boat with the city lighting up on both banks." },
      { type: "img", src: `${S}/bangkok-1.jpg`, alt: "A big painted number over the open doors of a converted warehouse in Bangkok", caption: "Warehouse 30, where the old riverside sheds are shops now." },
      { type: "p", text: "Day three we split up. One of us went to the BTS concert, the rest went to the Train Night Market and came back with a kimono and a first ride on the back of a motorbike. Splitting up is underrated. You get two stories instead of one compromise." },
      { type: "h2", text: "Day 4: Wat Arun, and the fireworks that never came" },
      { type: "p", text: "Wat Arun in traditional Thai dress, which sounds like a photo op and is, but the temple earns it. The tiles catch every bit of light there is. That night we walked the old city waiting for fireworks that never came. Write that down too. The things that didn't happen are half the trip." },
      { type: "h2", text: "Day 5: Koh Larn, one more swim, and no boats left" },
      { type: "p", text: "Koh Larn is a short boat ride from Pattaya and it's the kind of beach that makes you say \"one more swim\" four times. On the fifth one the boats had stopped. We got home on a boat in the dark, the phone's map showing a little dot crossing black water, and then walked Walking Street at night because what else are you going to do with that much adrenaline." },
      { type: "tip", text: "Screenshot the map on the nights that go wrong. A dot on black water at 8:14 pm tells the story better than any photo you'll take." },
      { type: "h2", text: "Days 6 to 9: Big Buddha, a night bus feeling and kra pao" },
      { type: "img", src: `${S}/burgundy-bus.jpg`, alt: "A woman walking past a long burgundy coach parked on a Bangkok street", caption: "The bus back to Bangkok, and the walk to find it." },
      { type: "p", text: "Big Buddha in the morning, then the bus back to Bangkok. Lumpini Park on a hired bike, lizards the size of small dogs and old men doing tai chi like it's nothing. Korean food one night because sometimes you need a break from being brave. Then the best day of the trip: Sampeng Lane and Talat Noi, getting completely lost looking for Si Phraya pier, and a river cruise at night with the temples lit gold." },
      { type: "img", src: `${S}/heron-garden.jpg`, alt: "Two white heron statues in a lush garden with a curving stone path", caption: "Somewhere between the mall and the river." },
      { type: "p", text: "The last full day was shopping, the hunt for ChaTraMue tea at Platinum, and the pool. The flight home was around one in the morning, which means the last memory of Bangkok is a plate of basil chicken at a counter somewhere near the airport. Kra pao, fried egg on top, too much chilli. Perfect." },
      { type: "h2", text: "What came home" },
      { type: "list", items: [
        "A boat ticket, a BTS card and a coffee lid with lipstick on it.",
        "A brass room number 9 that I photographed instead of stealing.",
        "Eight photos I actually like out of about nine hundred.",
        "A day page for every day, filled in on the plane.",
      ] },
      { type: "p", text: "Those pages are free now. The [Bangkok trip in review](/templates) is the filled-in example, and the [blank day pages](/templates) are the ones to copy. If you want to know how to keep up while it's all happening, read [how to keep a travel journal you'll actually finish](/journal/how-to-keep-a-travel-journal)." },
    ],
  },
  {
    slug: "how-to-keep-a-travel-journal",
    title: "How to keep a travel journal you'll actually finish",
    description:
      "Most travel journals die on day three. Here's how to keep one going: three lines a night, keep the paper scraps, and fill the pretty pages later.",
    kicker: "how-to",
    category: "How-to",
    published: "2026-12-14",
    minutes: 5,
    photo: `${S}/bangkok-8.jpg`,
    photoAlt: "A latte with leaf art and a slice of chocolate cake on a café table, seen from above",
    cover: "/images/journal/how-to-keep-a-travel-journal.jpg",
    keywords: ["how to keep a travel journal", "travel journal ideas", "travel journal for beginners", "travel diary tips"],
    body: [
      { type: "p", text: "Everybody buys the beautiful notebook. Everybody writes two lovely pages on the plane. And then the trip happens, and the trip is loud and hot and delicious and exhausting, and the notebook sits at the bottom of the bag next to a squashed granola bar until you get home and feel guilty about it." },
      { type: "p", text: "Here's the thing: the journal didn't fail. The plan did. You tried to write the finished thing while you were still living it. Split those two jobs and it gets easy." },
      { type: "h2", text: "1. On the road, write three lines a night" },
      { type: "p", text: "Not a page. Three lines. What you ate, where you got lost, one thing somebody said. That's it. Three lines takes two minutes in bed, and two minutes is a habit you can keep for ten days. A page is homework." },
      { type: "list", ordered: true, items: [
        "**Best bite:** the thing you'd fly back for.",
        "**Wrong turn:** where it went sideways, because it always does.",
        "**One line:** something overheard, a sign, a joke, a smell.",
      ] },
      { type: "h2", text: "2. Keep the paper, all of it" },
      { type: "p", text: "Tickets, receipts, the sugar packet from the café, the wristband, the boat stub. Shove it all in an envelope in the back of the notebook. You won't know what matters until later, and it weighs nothing. There's a whole list in [what to keep for your travel scrapbook](/journal/what-to-keep-for-your-travel-scrapbook)." },
      { type: "h2", text: "3. Take one photo on purpose each day" },
      { type: "p", text: "You'll take hundreds by accident. Take one on purpose: the one you'd print. Star it in your camera roll that night. When you get home, you've got the hero for every page already picked." },
      { type: "tip", text: "If your phone stays on home time abroad, your photos will still know which day they were taken. Trust the photo, not your memory of what day it was." },
      { type: "h2", text: "4. Make the pretty pages when you're home" },
      { type: "p", text: "This is where the three lines, the envelope and the starred photos turn into something you'll keep. Print a [day page](/templates), glue the photo, tape the ticket, copy over your three lines and add whatever comes back to you. It comes back. It always does when you're holding the ticket." },
      { type: "p", text: "Start with the [My trip in review](/templates) pages if you want a shape to fill: top three moments, best meal, would I go back. If your trip was more cafés than temples, the [matcha set](/templates) has a café crawl page. If it was more 2 am than 2 pm, the [nightlife set](/templates) is yours." },
      { type: "h2", text: "5. Don't make it look like anybody else's" },
      { type: "p", text: "Not every journal needs dried flowers and torn edges. Yours can be black and neon, all clean lines, manga panels, whatever looks like you. We wrote a whole piece on that: [your travel journal doesn't have to look vintage](/journal/travel-journal-styles)." },
    ],
  },
  {
    slug: "street-food-night-market-journal",
    title: "Eat first, write later: how to journal street food and night markets",
    description:
      "Street food doesn't wait for you to find a pen. How to remember every stall, every bite and every bad decision at a night market, and turn it into a page.",
    kicker: "guide",
    category: "Guide",
    published: "2026-12-14",
    minutes: 5,
    photo: `${S}/bangkok-4.jpg`,
    photoAlt: "The glowing sign and string lights of a train night market in Bangkok after dark",
    cover: "/images/journal/street-food-night-market-journal.jpg",
    keywords: ["night market journal", "street food journal", "food travel journal", "Bangkok night market food"],
    body: [
      { type: "p", text: "The best meals of any trip happen standing up. Plastic stool if you're lucky. Somebody's grandmother working a wok over a flame that would get a restaurant shut down anywhere else, and you, eating something you can't name, sweating, happy." },
      { type: "p", text: "And then you can't remember any of it. Not the name, not the stall, not whether it was the third or the fourth one that made you cry. So here's how to keep it, without ruining the night." },
      { type: "h2", text: "Rule one: eat first" },
      { type: "p", text: "Do not stand at the stall with a notebook. Nobody wants that, least of all you. Eat. Then, while you're walking to the next one, take ten seconds and do the following." },
      { type: "list", items: [
        "**Photograph the sign,** not just the food. The sign is the name you'll need later.",
        "**Photograph the menu board** if there is one, even if you can't read it. Translate it at home.",
        "**Voice note one sentence:** \"stall four, the pork thing, too much chilli, would die for it again.\"",
        "**Keep the bag or the stick** if it's not disgusting. Flattened, it's a sticker.",
      ] },
      { type: "h2", text: "Rule two: rate it with your body, not stars" },
      { type: "p", text: "Five stars means nothing. \"I went back for seconds\" means everything. \"I'd fly back for this\" means more. On the [night market crawl page](/templates) there's a chilli scale for how spicy it was and one line for the one you'd fly back for. That line is the whole point." },
      { type: "h2", text: "Rule three: write it on the bus" },
      { type: "p", text: "Night markets end, and then there's the ride home: the night bus, the tuk-tuk, the long walk. That's your writing time. Phone in hand, go through the photos you just took and give each one a sentence. You'll still taste it. You won't tomorrow." },
      { type: "tip", text: "Leave money off the pretty page. Keep what things cost in your notes if you like, but the page you keep should be about the food, not the bill." },
      { type: "h2", text: "Rule four: let the bad ones in" },
      { type: "p", text: "The durian you regretted. The thing that turned out to be blood. The stall that was closed after you walked forty minutes. Those go on the page too. A food journal full of only perfect meals is an advertisement. Yours is a diary." },
      { type: "p", text: "Want a page to start with? The free [nightlife set](/templates) has a night market crawl with six stalls, a night out page and a gig setlist. And if you're doing Bangkok, read [Bangkok in ten days](/journal/bangkok-in-ten-days) for the night we lost the last boat." },
    ],
  },
  {
    slug: "what-to-keep-for-your-travel-scrapbook",
    title: "Receipts, tickets and coffee lids: what to keep for your travel scrapbook",
    description:
      "The best travel scrapbook pages are made from things you nearly threw away. A list of what to keep on a trip, how to flatten it, and what to do when you can't keep it.",
    kicker: "guide",
    category: "Guide",
    published: "2026-12-14",
    minutes: 4,
    photo: `${S}/bangkok-7.jpg`,
    photoAlt: "A brass number 9 on a polished wooden door",
    cover: "/images/journal/what-to-keep-for-your-travel-scrapbook.jpg",
    keywords: ["travel scrapbook ideas", "travel ephemera", "what to keep from a trip", "scrapbook souvenirs"],
    body: [
      { type: "p", text: "A souvenir shop sells you a memory somebody else picked. The real ones are already in your pockets: crumpled, a bit damp, about to go in a bin at the airport. Stop. Those are your scrapbook." },
      { type: "h2", text: "Keep these" },
      { type: "list", items: [
        "**Transport:** train and metro cards, boat stubs, boarding passes, bus tickets with the times stamped on.",
        "**Food:** sugar packets, chopstick sleeves, napkins with a logo, a menu if they'll let you, the bag from the market.",
        "**Entry:** temple and museum tickets, gig wristbands, the stamp they put on your hand.",
        "**Paper you didn't ask for:** flyers, maps from the hotel desk, a fortune, a business card from the guy who fixed your sandal.",
        "**Nature:** one leaf, one flower, pressed flat in the back of a book. Check the rules before you bring plants home.",
        "**Writing:** a note someone left you, a receipt you scribbled on, the hotel notepad page.",
      ] },
      { type: "h2", text: "When you can't keep it, photograph it close" },
      { type: "img", src: `${S}/bangkok-2.jpg`, alt: "A small vase of blue orchids on a wooden table", caption: "Couldn't keep the orchid. Kept the photo, and cut it out." },
      { type: "p", text: "The door number, the coffee lid, the orchid on the hotel table, the cat in the lobby. Get close, fill the frame, plain background if you can. At home you can cut it out and use it like a sticker. That's how the [Bangkok stickers](/templates) were made: a blue orchid, a brass 9, a bronze pig and a coffee lid with lipstick on it." },
      { type: "h2", text: "Flatten everything the same night" },
      { type: "p", text: "One envelope, one heavy book. Every night, the day's scraps go in the envelope and the envelope goes in the book. By the end of the trip it's all flat and dry and in order. Write the day on the envelope if you're keeping one per day." },
      { type: "tip", text: "Thermal receipts fade. Photograph them the day you get them, or photocopy them at home before you glue them in." },
      { type: "h2", text: "Then fill the gaps" },
      { type: "p", text: "You'll still have gaps: no ticket for the best day, nothing from the beach. That's what stickers are for. The free [vintage and ephemera sticker packs](/templates) have film strips, postmarks, tags, washi tape and wax seals to frame what you did keep. For a page to put it all on, start with a [day page](/templates), and if you want the bigger picture of how to keep up on the road, read [how to keep a travel journal you'll actually finish](/journal/how-to-keep-a-travel-journal)." },
    ],
  },
  {
    slug: "travel-journal-styles",
    title: "Your travel journal doesn't have to look vintage",
    description:
      "Dried flowers and torn paper aren't the only way. Five travel journal styles, vintage, minimalist, emo, anime and party, and how to make your pages look like you.",
    kicker: "guide",
    category: "Guide",
    published: "2026-12-14",
    minutes: 4,
    photo: `${S}/mirror-selfie-thai-mural.jpg`,
    photoAlt: "A mirror selfie in front of a colourful Thai mural and bamboo screens",
    cover: "/images/journal/travel-journal-styles.jpg",
    keywords: ["travel journal styles", "aesthetic travel journal", "travel journal layout ideas", "minimalist travel journal", "anime journal"],
    body: [
      { type: "p", text: "Search \"travel journal\" and you get one look: kraft paper, pressed lavender, a brass key, a typewriter font. It's lovely. It's also not everyone. If your trip was a gig, a night bus and a 4 am noodle bowl, lavender is lying about it." },
      { type: "p", text: "Sojournal is built on the idea that a journal should look like the person who kept it. Here are five ways to go." },
      { type: "h2", text: "Vintage" },
      { type: "p", text: "Warm paper, postmarks, wax seals, a polaroid taped at an angle. Best for slow trips, old cities and anyone who keeps every ticket. The [ephemera and vintage sticker packs](/templates) are free if you want to start here." },
      { type: "h2", text: "Minimalist" },
      { type: "p", text: "White space, one photo, one line. Black pen, no stickers, a grid. It works because it's ruthless: you have to pick the one moment that mattered. Try the [Trip at a glance page](/templates) in cream and leave most of it empty on purpose." },
      { type: "h2", text: "Emo" },
      { type: "p", text: "Black pages, silver pen, safety pins, setlists, band tees in the photos, the night you cried in the hostel. Honest and loud. The [nightlife set](/templates), with its gig setlist page, is the closest we have so far." },
      { type: "h2", text: "Anime and manga" },
      { type: "p", text: "Panels instead of pages. Your day as a four-panel strip: arrive, get lost, eat, triumphant final pose. Speech bubbles for things people said. It's the most fun you'll have with a journal, and you don't have to draw well. Stick figures in panels still read like a story." },
      { type: "h2", text: "Party" },
      { type: "p", text: "Neon, wristbands, glitter tape, the blurry photo that's somehow the best one. Rank the nights. Keep the drink tickets. Write the next-morning verdict: legendary, fun, fine or never again." },
      { type: "tip", text: "You don't have to pick one. A beach day can be minimalist and the night after can be pure party. Same trip, different pages." },
      { type: "p", text: "See all five side by side in the [style gallery](/#styles). And if you're more matcha than mezcal, or more trail than nightclub, the free [matcha and nature sets](/templates) are there too. Need a starting point for what to write? [How to keep a travel journal you'll actually finish](/journal/how-to-keep-a-travel-journal) covers it." },
    ],
  },
];

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
