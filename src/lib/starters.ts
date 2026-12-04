import { normaliseStore, type StoreSettings } from "@/lib/store-config";
import { normaliseTheme, type ThemeLayout } from "@/lib/theme-config";

/**
 * Ready-made starting points for a new store: brand, layout, product lines, categories and (empty, unpublished) collections.
 * Never products, orders, customers or keys. Used by Admin > Stores ("Start a store from a template") and by the demo data.
 */
export type Starter = {
  id: string; name: string; blurb: string;
  store: Partial<StoreSettings>;
  theme: Partial<ThemeLayout>;
  franchises: { slug: string; name: string; tagline: string; description: string; accent: string }[];
  categories: { slug: string; name: string; description: string }[];
  collections: { slug: string; name: string; description: string }[];
};

export const OSAKA76: Starter = {
  id: "osaka76", name: "Osaka76", blurb: "Premium streetwear: white catalogue look, slim header, banner slides, members club, hoodies, tees, trousers, outerwear, hats and accessories.",
  store: {
    name: "Osaka76", legalName: "Osaka76", tagline: "Premium streetwear", heroHeading: "Osaka76 premium streetwear",
    description: "Heavyweight, boxy, made to last. Premium streetwear drawn from Osaka nights.",
    logoUrl: "/osaka76/logo-white.png", logoWidth: 604, logoHeight: 600, logoLabel: "",
    accent: "#e4002b", dark: "#0a0a0a", light: "#ffffff", text: "#0a0a0a", font: "modern", radius: 0, uppercaseButtons: true, announcements: [],
  },
  theme: {
    header: "slim", card: "catalogue", productPage: "split", footer: "full",
    home: [{ id: "split", on: true }, { id: "slides", on: false }, { id: "new", on: true }, { id: "categories", on: true }, { id: "loyalty", on: true }, { id: "featured", on: true }, { id: "story", on: true }, { id: "hero", on: false }, { id: "characters", on: false }, { id: "gift-cards", on: false }],
    storyTitle: "Born in Osaka",
    storyText: "Osaka76 started with one heavyweight hoodie and a simple rule: if it is not worth wearing for ten years, we do not make it. Every piece is cut boxy, washed by hand and numbered by drop.",
    split: [
      { image: "/osaka76/osaka-street-tee.jpg", label: "Winter 76", title: "Osaka Street", label1: "Shop now", href1: "/new", label2: "Shop tees", href2: "/categories/tees" },
      { image: "/osaka76/drunken-octopus-tee.jpg", label: "Dotonbori", title: "Drunken Octopus", label1: "Shop now", href1: "/categories/tees", label2: "Shop collection", href2: "/collections/streetwear-hats" },
    ],
    slides: [
      { image: "/osaka76/banner-1.svg", headline: "Winter 76 is here", text: "Heavyweight hoodies, boxy tees and the new Kansai puffer.", label1: "Shop new arrivals", href1: "/new", label2: "Shop outerwear", href2: "/categories/outerwear" },
      { image: "/osaka76/banner-2.svg", headline: "The Members Club", text: "Early access to every drop, points on every order.", label1: "Join the club", href1: "/account", label2: "", href2: "" },
    ],
    lookbook: [
      { image: "/osaka76/look-1.svg", title: "Core", caption: "Everyday essentials", href: "/franchises/core" }, { image: "/osaka76/look-2.svg", title: "Archive", caption: "Numbered, limited drops", href: "/franchises/archive" },
      { image: "/osaka76/look-3.svg", title: "Winter 76", caption: "Heavyweight layers", href: "/categories/outerwear" }, { image: "/osaka76/look-4.svg", title: "Bestsellers", caption: "What everyone is wearing", href: "/collections/bestsellers" },
      { image: "/osaka76/look-5.svg", title: "New arrivals", caption: "The latest drop", href: "/new" },
    ],
    loyalty: { title: "The Osaka76 Members Club", text: "Free to join. Made for people who never miss a drop.", bullets: ["Early access to every drop", "Points on every order", "Members-only restocks"], joinLabel: "Join", joinHref: "/account", image: "" },
  },
  franchises: [
    { slug: "core", name: "Core", tagline: "The everyday range", description: "Year-round essentials.", accent: "#e4002b" },
    { slug: "archive", name: "Archive", tagline: "Limited runs", description: "Numbered, limited and gone when sold out.", accent: "#0a0a0a" },
  ],
  categories: ["hoodies", "tees", "trousers", "outerwear", "hats", "accessories"].map((c) => ({ slug: c, name: c[0].toUpperCase() + c.slice(1), description: `Osaka76 ${c}.` })),
  collections: [
    { slug: "new-arrivals", name: "New arrivals", description: "The latest drop." },
    { slug: "bestsellers", name: "Bestsellers", description: "What everyone is wearing." },
    { slug: "streetwear-hats", name: "Caps & Hats", description: "Shop caps and hats from Osaka76. From structured baseball caps and truckers to washed bucket hats and ribbed beanies, every piece is cut from premium materials with refined detailing." },
  ],
};

export const MISSPETTY: Starter = {
  id: "misspetty", name: "Miss Petty", blurb: "Luxury beauty maison layout: scrolling ticker, light header, full-bleed hero, story split, new arrivals, campaign banner, best sellers, journal, rewards and payments, dark newsletter.",
  store: {
    name: "Miss Petty", legalName: "Miss Petty", tagline: "Maison de Beauté", heroHeading: "Miss Petty: Beauty, Crafted with Intention",
    description: "Maison de Beauté — crafting luxury cosmetics with intention and integrity.",
    logoUrl: "/petty/logo.svg", logoWidth: 1080, logoHeight: 475, logoLabel: "",
    accent: "#c98b7a", accent2: "#b08d57", dark: "#1a1410", light: "#fcfbf9", text: "#1a1410", font: "luxe", radius: 0, uppercaseButtons: true, announcements: [{ text: "Reveal Your Natural Glow", href: "" }, { text: "Healthy Skin Starts Here", href: "" }, { text: "Pure Care For Skin", href: "" }, { text: "Complimentary Shipping On All Orders", href: "" }],
  },
  theme: {
    header: "maison", card: "minimal", productPage: "stacked", footer: "full",
    home: [{ id: "slides", on: true }, { id: "story", on: true }, { id: "new", on: true }, { id: "campaign", on: true }, { id: "featured", on: true }, { id: "journal", on: true }, { id: "rewards", on: true }, { id: "hero", on: false }, { id: "split", on: false }, { id: "categories", on: false }, { id: "characters", on: false }, { id: "loyalty", on: false }, { id: "gift-cards", on: false }],
    storyTitle: "The Art of the Rouge", storyEyebrow: "The Maison", storyLabel: "Discover Our Story", storyHref: "/shop", storyImage: "https://images.pexels.com/photos/17566314/pexels-photo-17566314.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600",
    storyText: "Miss Petty is a maison built on the belief that beauty is an art form. Each product is crafted with the finest ingredients, designed to empower and inspire. From our atelier to your vanity — experience luxury in every detail.",
    newEyebrow: "Just Arrived", newTitle: "New Arrivals", featuredEyebrow: "Most Coveted", featuredTitle: "Best Sellers",
    split: [], lookbook: [],
    slides: [{ eyebrow: "The Autumn Rouge Collection", image: "https://images.pexels.com/photos/17566310/pexels-photo-17566310.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", headline: "Beauty, Crafted with Intention", text: "Discover a limited edition tribute to the season — deep bordeaux, warm cuivre, and velvety noir.", label1: "Discover the Collection", href1: "/shop", label2: "", href2: "" }],
    campaign: { image: "https://images.pexels.com/photos/7290611/pexels-photo-7290611.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", eyebrow: "Seasonal Campaign", title: "The Velvet Edit", text: "A curated selection of our most coveted velvet finishes — for the season of transformation.", label: "Shop the Edit", href: "/shop" },
    journal: { eyebrow: "The Journal", title: "Beauty Notes", items: [
      { image: "https://images.pexels.com/photos/3219424/pexels-photo-3219424.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", title: "The Art of the Rouge", text: "A timeless exploration of lip colour as self-expression.", href: "/shop" },
      { image: "https://images.pexels.com/photos/1470165/pexels-photo-1470165.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", title: "Ingredients with Integrity", text: "Inside our commitment to clean, conscious beauty.", href: "/shop" },
      { image: "https://images.pexels.com/photos/17022657/pexels-photo-17022657.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", title: "Behind the Collection", text: "A film on the making of the Autumn Rouge.", href: "/shop" },
    ] },
    loyalty: { title: "Earn While You Shop", text: "Collect Elixir Points on every order. Climb from Initiate to Connoisseur to Maison and spend your points on future purchases.", bullets: ["10 points for every £1 spent", "Member tiers: Initiate, Connoisseur, Maison", "Use points towards future purchases"], joinLabel: "Learn About Elixir Points", joinHref: "/elixir-points", image: "" },
    pages: {"about": {"heroImage": "https://images.pexels.com/photos/17566314/pexels-photo-17566314.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "heroEyebrow": "OUR STORY", "heroTitle": "The Miss Petty Maison", "heroText": "Beauty, crafted with intention since 2019.", "storyImage": "https://images.pexels.com/photos/17566310/pexels-photo-17566310.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "storyEyebrow": "THE BEGINNING", "storyTitle": "From a Grandmother's Vanity to a Modern Maison", "story": ["Miss Petty was founded by a makeup artist who grew up surrounded by the glamour of her grandmother's vanity — a world of gold compacts, silk powder puffs, and rouge tins that felt like treasure.", "That childhood fascination became a lifelong passion, and in 2019, a maison was born. Miss Petty marries old-world elegance with modern innovation, creating beauty products that feel as luxurious as they look.", "Every formula is crafted in our atelier with the finest, skin-loving ingredients. We believe in luxury without compromise — beauty that empowers, endures, and tells a story."], "valuesEyebrow": "WHAT WE STAND FOR", "valuesTitle": "Our Values", "values": [{"icon": "leaf", "title": "Clean Beauty", "text": "Consciously formulated without parabens, phthalates, or synthetic fragrances. Skin-loving ingredients, always."}, {"icon": "heart", "title": "Cruelty-Free", "text": "Never tested on animals. Leaping Bunny certified and proudly vegan across our core collection."}, {"icon": "award", "title": "Craftsmanship", "text": "Each product is crafted in our atelier with meticulous attention to detail and the finest ingredients."}, {"icon": "globe", "title": "Sustainable", "text": "Recyclable packaging, responsible sourcing, and carbon-neutral shipping on every order."}], "atelierEyebrow": "THE ATELIER", "atelierTitle": "Where Beauty is Crafted", "atelierText": "Our atelier is where science meets artistry. Every product begins with meticulous research into the finest ingredients, followed by careful formulation and rigorous testing. The result: luxury beauty that performs as beautifully as it looks.", "atelierImage": "https://images.pexels.com/photos/1470165/pexels-photo-1470165.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "atelierLabel": "Explore the Collections", "atelierHref": "/shop", "ctaTitle": "Join the Maison", "ctaText": "Discover beauty crafted with intention.", "ctaLabel": "Shop All Products", "ctaHref": "/shop"}, "discover": {"heroImage": "https://images.pexels.com/photos/7290611/pexels-photo-7290611.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "heroEyebrow": "THE MAISON", "heroTitle": "Beauty, Crafted with Intention", "heroText": "Discover the world of Miss Petty — where beauty meets artistry, and every product tells a story.", "aboutImage": "https://images.pexels.com/photos/17566314/pexels-photo-17566314.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "aboutEyebrow": "ABOUT MISS PETTY", "aboutTitle": "A Maison Born from Passion", "about": ["Miss Petty began with a simple belief: that beauty should be an expression of individuality, not conformity. Founded by a makeup artist who grew up surrounded by the glamour of her grandmother's vanity, the maison marries old-world elegance with modern innovation.", "Every product is crafted in our atelier with the finest ingredients, designed to empower, inspire, and endure. We believe in luxury without compromise — beauty that feels as good as it looks."], "aboutLabel": "Discover Our Story", "aboutHref": "/about", "journalEyebrow": "THE JOURNAL", "journalTitle": "Beauty Notes", "readLabel": "Read More", "entries": [{"image": "https://images.pexels.com/photos/3219424/pexels-photo-3219424.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "kind": "JOURNAL", "title": "The Art of the Rouge", "text": "A timeless exploration of lip colour as self-expression, tracing the history of the rouge from ancient ritual to modern couture.", "href": "/about"}, {"image": "https://images.pexels.com/photos/1470165/pexels-photo-1470165.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "kind": "TUTORIAL", "title": "Ingredients with Integrity", "text": "Inside our commitment to clean, conscious beauty — from sourcing to formulation.", "href": "/discover"}, {"image": "https://images.pexels.com/photos/17022657/pexels-photo-17022657.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "kind": "JOURNAL", "title": "Behind the Collection", "text": "A film on the making of the Autumn Rouge — from concept to atelier.", "href": "/discover"}, {"image": "https://images.pexels.com/photos/7290611/pexels-photo-7290611.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600", "kind": "TUTORIAL", "title": "The Velvet Edit", "text": "Our seasonal selection of the most coveted velvet finishes.", "href": "/shop?filter=best"}], "values": [{"title": "Clean Formulas", "text": "Consciously crafted with the finest, skin-loving ingredients — free from compromise."}, {"title": "Cruelty-Free", "text": "Never tested on animals. Always tested by artists, for beauty that is kind."}, {"title": "Sustainable Luxury", "text": "Recyclable packaging and responsible sourcing, because beauty should not cost the earth."}], "ctaTitle": "Begin Your Beauty Ritual", "ctaText": "Explore our collections and discover products crafted to elevate your daily ritual.", "ctaLabel": "Shop All Products", "ctaHref": "/shop"}, "contact": {"eyebrow": "CONCIERGE", "title": "Get in Touch", "text": "Our beauty concierge team is here to help with product advice, order enquiries, and anything else you need.", "infoTitle": "Contact Information", "emailSub": "We respond within 24 hours", "conciergeTitle": "Beauty Concierge", "conciergeText": "Need help choosing the right shade or product? Our beauty experts offer complimentary consultations.", "conciergeLabel": "Ask a question", "conciergeHref": "/help", "formTitle": "Send a Message"}},
    product: {"trust": [{"label": "Free Shipping", "sub": "On orders over £75", "icon": "truck"}, {"label": "30-Day Returns", "sub": "Easy & free", "icon": "return"}, {"label": "Clean Formula", "sub": "Dermatologist tested", "icon": "shield"}], "benefits": ["Long-lasting colour with a weightless feel", "Enriched with nourishing botanicals", "Cruelty-free and vegan formula", "Suitable for sensitive skin"], "ingredientsNote": "Our formulas are crafted with consciously sourced, skin-loving ingredients. Free from parabens, phthalates, and synthetic fragrances. Dermatologist-tested and suitable for all skin types.", "relatedEyebrow": "You May Also Like", "relatedTitle": "Related Products", "bagLabel": "Add to Bag"},
    menu: {"types": [{"label": "Lipstick", "href": "/search?q=Lipstick"}, {"label": "Lip Cream", "href": "/search?q=Lip+Cream"}, {"label": "Lip Gloss", "href": "/search?q=Lip+Gloss"}, {"label": "Foundation", "href": "/search?q=Foundation"}, {"label": "Powder", "href": "/search?q=Powder"}, {"label": "Blush", "href": "/search?q=Blush"}, {"label": "Eye Shadow", "href": "/search?q=Eye+Shadow"}], "extra": [{"label": "New Arrivals", "href": "/new"}, {"label": "Sets", "href": "/shop?filter=limited"}], "discover": [{"label": "About Miss Petty", "href": "/about"}, {"label": "Beauty Journal", "href": "/discover#journal"}, {"label": "Tutorials", "href": "/discover#journal"}, {"label": "Ingredients", "href": "/discover#journal"}, {"label": "Contact", "href": "/contact"}], "editorial": [{"title": "The Art of the Rouge", "link": "Read the journal", "href": "/discover#journal", "image": "https://images.pexels.com/photos/3219424/pexels-photo-3219424.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600"}, {"title": "Behind the Collection", "link": "Watch the film", "href": "/discover#journal", "image": "https://images.pexels.com/photos/17022657/pexels-photo-17022657.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600"}, {"title": "Ingredients with Integrity", "link": "Discover more", "href": "/discover#journal", "image": "https://images.pexels.com/photos/1470165/pexels-photo-1470165.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600"}], "campaign": {"title": "The Autumn Rouge Collection", "text": "A limited edition tribute to the season — deep bordeaux, warm cuivre, and velvety noir.", "label": "Discover the collection", "href": "/shop?filter=limited", "image": "https://images.pexels.com/photos/17566310/pexels-photo-17566310.jpeg?auto=compress&cs=tinysrgb&h=1200&w=1600"}, "bestSellersHref": "/shop?filter=best", "limitedHref": "/shop?filter=limited", "careTitle": "Customer Care", "care": [{"title": "DIRECT ACCESS", "items": [{"label": "Track My Order", "href": "/track-order", "icon": "package"}, {"label": "Contact Us", "href": "/contact", "icon": "mail"}, {"label": "Help Center / FAQs", "href": "/help", "icon": "help"}, {"label": "Klarna", "href": "/payment-options", "icon": "truck"}, {"label": "Clearpay", "href": "/payment-options", "icon": "truck"}, {"label": "PayPal Pay in 3", "href": "/payment-options", "icon": "truck"}, {"label": "Elixir Points", "href": "/elixir-points", "icon": "sparkles"}]}, {"title": "THE MAISON", "items": [{"label": "About Miss Petty", "href": "/about", "icon": "leaf"}, {"label": "Sustainability & Refills", "href": "/about", "icon": "leaf"}, {"label": "Store Locator", "href": "/help", "icon": "pin"}, {"label": "Book Virtual Consultation", "href": "/help", "icon": "video"}]}, {"title": "ACCOUNT", "items": [{"label": "Sign In", "href": "/account", "icon": "user"}, {"label": "Order History", "href": "/account", "icon": "list"}, {"label": "Saved Shades", "href": "/wishlist", "icon": "sparkles"}]}]},
    payments: { eyebrow: "Flexible Payments", title: "Pay Your Way", items: [
      { name: "Klarna", text: "3 interest-free payments", href: "/payment-options" },
      { name: "Clearpay", text: "4 interest-free payments", href: "/payment-options" },
      { name: "PayPal Pay in 3", text: "3 interest-free payments", href: "/payment-options" },
    ] },
  },
  franchises: [
    { slug: "miss-petty", name: "Miss Petty", tagline: "Maison de Beauté", description: "The signature Miss Petty range.", accent: "#c98b7a" },
    { slug: "autumn-rouge", name: "Autumn Rouge", tagline: "Limited edition", description: "A limited edition tribute to the season: deep bordeaux, warm cuivre and velvety noir.", accent: "#7a1c2f" },
  ],
  categories: [
    { slug: "lips", name: "Lip Collection", description: "Lipsticks, glosses and liners." },
    { slug: "face", name: "Face Collection", description: "Powders, primers and finishing touches." },
    { slug: "foundation", name: "Foundation", description: "Foundations in seven shades." },
    { slug: "eyes", name: "Eye Collection", description: "Shadows, liners and mascara." },
    { slug: "cheeks", name: "Cheeks", description: "Blushes and bronzers." },
  ],
  collections: [
    { slug: "new-arrivals", name: "New arrivals", description: "Just arrived at the maison." },
    { slug: "bestsellers", name: "Best sellers", description: "Our most coveted pieces." },
    { slug: "autumn-rouge", name: "The Autumn Rouge Collection", description: "A limited edition tribute to the season." },
  ],
};

export const PETTY_LADY: Starter = {
  id: "petty-lady", name: "Petty Lady", blurb: "Fast fashion marketplace: wide search bar header, a row of links, a black offers strip, edge-to-edge four-column grid with sale prices, dresses, tops, co-ords, shoes and accessories.",
  store: {
    name: "Petty Lady", legalName: "Petty Lady", tagline: "Fashion for every night out", heroHeading: "Petty Lady",
    description: "New dresses, tops, co-ords and shoes every week, at prices that make sense.",
    logoUrl: "", logoWidth: 0, logoHeight: 0, logoLabel: "",
    accent: "#d33f3f", dark: "#000000", light: "#ffffff", text: "#000000", font: "modern", radius: 0, uppercaseButtons: true,
    announcements: [{ text: "Mystery discount: up to 20% off with code PETTY20", href: "" }, { text: "Winter deals: 30% off almost everything", href: "/shop" }, { text: "Free delivery on orders over 50 pounds", href: "" }],
  },
  theme: {
    header: "market", card: "market", productPage: "split", footer: "full",
    home: [{ id: "slides", on: true }, { id: "new", on: true }, { id: "categories", on: true }, { id: "featured", on: true }, { id: "story", on: false }, { id: "loyalty", on: false }, { id: "hero", on: false }, { id: "characters", on: false }, { id: "gift-cards", on: false }, { id: "split", on: false }],
  },
  franchises: [{ slug: "petty-lady", name: "Petty Lady", tagline: "The main range", description: "Everything from the Petty Lady studio.", accent: "#d33f3f" }],
  categories: [
    { slug: "dresses", name: "Dresses", description: "Mini, midi and maxi dresses for every occasion." },
    { slug: "tops", name: "Tops", description: "Bodysuits, corsets, knits and basics." },
    { slug: "co-ords", name: "Co-ords", description: "Matching sets, ready to wear." },
    { slug: "coats-jackets", name: "Coats and jackets", description: "Outerwear for the cold months." },
    { slug: "shoes", name: "Shoes", description: "Heels, boots and trainers." },
    { slug: "accessories", name: "Accessories", description: "Bags, jewellery and finishing touches." },
  ],
  collections: [{ slug: "new-in", name: "New in", description: "This week's arrivals." }, { slug: "sale", name: "Sale", description: "Reduced to clear." }],
};

export const STARTERS: Starter[] = [OSAKA76, MISSPETTY, PETTY_LADY];
export const starterById = (id: string) => STARTERS.find((s) => s.id === id) ?? null;

/** The settings a starter writes, cleaned the same way the admin cleans them on save. */
export const starterSettings = (s: Starter, name: string): { store: StoreSettings; theme: ThemeLayout } => ({
  store: normaliseStore({ ...s.store, name, legalName: name }),
  theme: normaliseTheme(s.theme),
});
