const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const StoreSettings = require('../models/StoreSettings');
const BlogPost = require('../models/BlogPost');

const CATEGORIES = [
  {
    name: 'Dresses',
    description: 'Curated midi dresses, wrap silhouettes, and evening styles.',
    displayOrder: 1,
    image: { url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Tops & T-shirts',
    description: 'Curated blouses, crisp cotton shirts, and everyday tops.',
    displayOrder: 2,
    image: { url: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Kurtis & Ethnic Wear',
    description: 'Handpicked cotton kurtis and ethnic wear.',
    displayOrder: 3,
    image: { url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Jeans & Trousers',
    description: 'Straight-fit denim, wide-leg trousers, and tailored pants.',
    displayOrder: 4,
    image: { url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Skirts',
    description: 'Pleated midis and printed summer skirts.',
    displayOrder: 5,
    image: { url: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Co-ord Sets',
    description: 'Matching two-piece sets ready for effortless styling.',
    displayOrder: 6,
    image: { url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Jackets & Outerwear',
    description: 'Vintage denim jackets, cardigans, and structured layers.',
    displayOrder: 7,
    image: { url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80' },
  },
  {
    name: 'Party Wear',
    description: 'Evening dresses and occasion tops.',
    displayOrder: 8,
    image: { url: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80' },
  },
];

const buildDemoProducts = (catMap) => [
  {
    name: 'Floral Summer Midi Dress',
    sku: 'TMF-DEMO-001',
    brand: 'Sample Brand',
    category: catMap['Dresses'],
    subcategory: 'Midi Dresses',
    sellingPrice: 499,
    originalPrice: 1299,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Lightweight floral midi dress suitable for warm daytime outings. Steamed and cleaned prior to listing.',
    images: [
      { url: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['S', 'M'],
    color: 'Ivory Floral',
    material: 'Viscose Blend (Sample)',
    fit: 'A-Line Midi',
    condition: 'Like New',
    measurements: { bust: '35 in (Sample)', waist: '29 in (Sample)', length: '44 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No visible defects.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    isDemo: true,
    tags: ['everyday-casual', 'best-deals', 'demo'],
  },
  {
    name: 'Vintage Denim Jacket',
    sku: 'TMF-DEMO-002',
    brand: 'Sample Vintage Label',
    category: catMap['Jackets & Outerwear'],
    subcategory: 'Denim Jackets',
    sellingPrice: 699,
    originalPrice: 1599,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Classic medium-wash denim jacket with metal buttons and dual chest pockets.',
    images: [
      { url: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M'],
    color: 'Mid Blue',
    material: '100% Cotton Denim (Sample)',
    fit: 'Relaxed Fit',
    condition: 'Excellent',
    measurements: { bust: '38 in (Sample)', shoulder: '16 in (Sample)', length: '23 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: Natural denim wash softening.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    isDemo: true,
    tags: ['vintage-vibes', 'everyday-casual', 'demo'],
  },
  {
    name: 'Pastel Pink Crop Top',
    sku: 'TMF-DEMO-003',
    brand: 'Sample Studio',
    category: catMap['Tops & T-shirts'],
    subcategory: 'Crop Tops',
    sellingPrice: 299,
    originalPrice: 699,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Soft pastel pink cotton crop top with square neckline, easy to pair with high-rise denim or skirts.',
    images: [
      { url: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['XS', 'S'],
    color: 'Pastel Pink',
    material: 'Cotton Jersey (Sample)',
    fit: 'Fitted',
    condition: 'Like New',
    measurements: { bust: '32 in (Sample)', length: '16.5 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No visible defects.',
    stock: 1,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['everyday-casual', 'best-deals', 'minimal-chic', 'demo'],
  },
  {
    name: 'Elegant Black Party Dress',
    sku: 'TMF-DEMO-004',
    brand: 'Sample Evening',
    category: catMap['Party Wear'],
    subcategory: 'Evening Dresses',
    sellingPrice: 599,
    originalPrice: 1499,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Sleek black evening dress with subtle side slit and tailored silhouette.',
    images: [
      { url: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M'],
    color: 'Black',
    material: 'Crepe Polyester (Sample)',
    fit: 'Tailored Fit',
    condition: 'Like New',
    measurements: { bust: '36 in (Sample)', waist: '29 in (Sample)', length: '41 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No visible wear.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    isDemo: true,
    tags: ['party-ready', 'minimal-chic', 'demo'],
  },
  {
    name: 'Beige Casual Trousers',
    sku: 'TMF-DEMO-005',
    brand: 'Sample Workwear',
    category: catMap['Jeans & Trousers'],
    subcategory: 'Tailored Trousers',
    sellingPrice: 449,
    originalPrice: 1099,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Warm beige high-waisted straight trousers suitable for everyday and office styling.',
    images: [
      { url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M', 'L'],
    color: 'Warm Beige',
    material: 'Cotton Twill (Sample)',
    fit: 'High-Rise Straight',
    condition: 'Excellent',
    measurements: { waist: '30 in (Sample)', hips: '39 in (Sample)', length: '39 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: Light creasing from storage.',
    stock: 2,
    isFeatured: true,
    isNewArrival: false,
    isBestSeller: true,
    isDemo: true,
    tags: ['office-wear', 'minimal-chic', 'best-deals', 'demo'],
  },
  {
    name: 'Printed Ethnic Kurti',
    sku: 'TMF-DEMO-006',
    brand: 'Sample Ethnic',
    category: catMap['Kurtis & Ethnic Wear'],
    subcategory: 'Printed Kurtis',
    sellingPrice: 399,
    originalPrice: 899,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Breathable cotton straight kurti with subtle block-inspired prints and side slits.',
    images: [
      { url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M', 'L'],
    color: 'Cream & Sage',
    material: '100% Cotton (Sample)',
    fit: 'Straight Cut',
    condition: 'Excellent',
    measurements: { bust: '38 in (Sample)', length: '41 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No stains or tears.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['ethnic-elegance', 'everyday-casual', 'best-deals', 'demo'],
  },
  {
    name: 'Aesthetic Pleated Skirt',
    sku: 'TMF-DEMO-007',
    brand: 'Sample Boutique',
    category: catMap['Skirts'],
    subcategory: 'Pleated Skirts',
    sellingPrice: 349,
    originalPrice: 799,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Flowing accordion-pleated midi skirt with comfortable elastic waistband.',
    images: [
      { url: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1577900232427-18219b9166a0?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['S', 'M'],
    color: 'Dusty Pink',
    material: 'Chiffon with Lining (Sample)',
    fit: 'A-Line Midi',
    condition: 'Like New',
    measurements: { waist: '26-30 in (Sample)', length: '32 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No visible flaws.',
    stock: 1,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: true,
    isDemo: true,
    tags: ['minimal-chic', 'vintage-vibes', 'best-deals', 'demo'],
  },
  {
    name: 'White Oversized Shirt',
    sku: 'TMF-DEMO-008',
    brand: 'Sample Basics',
    category: catMap['Tops & T-shirts'],
    subcategory: 'Shirts',
    sellingPrice: 399,
    originalPrice: 999,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Crisp white button-down oversized shirt for effortless layering or office wear.',
    images: [
      { url: 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M', 'L'],
    color: 'White',
    material: 'Cotton Poplin (Sample)',
    fit: 'Oversized',
    condition: 'Excellent',
    measurements: { bust: '42 in (Sample)', shoulder: '17.5 in (Sample)', length: '28 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: Clean collar and cuffs.',
    stock: 1,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: true,
    isDemo: true,
    tags: ['office-wear', 'minimal-chic', 'best-deals', 'demo'],
  },
  {
    name: 'Lavender Co-ord Set',
    sku: 'TMF-DEMO-009',
    brand: 'Sample Contemporary',
    category: catMap['Co-ord Sets'],
    subcategory: 'Two-Piece Sets',
    sellingPrice: 799,
    originalPrice: 1899,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Matching pastel lavender relaxed top and wide-leg trousers set.',
    images: [
      { url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['S', 'M'],
    color: 'Soft Lavender',
    material: 'Linen Blend (Sample)',
    fit: 'Relaxed Set',
    condition: 'Like New',
    measurements: { bust: '35 in (Sample)', waist: '28 in (Sample)', length: '40 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No visible defects.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['minimal-chic', 'party-ready', 'demo'],
  },
  {
    name: 'Classic Blue Straight-Fit Jeans',
    sku: 'TMF-DEMO-010',
    brand: 'Sample Denim',
    category: catMap['Jeans & Trousers'],
    subcategory: 'Straight Jeans',
    sellingPrice: 599,
    originalPrice: 1399,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Classic mid-blue straight-fit jeans with five-pocket construction.',
    images: [
      { url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M'],
    color: 'Classic Blue',
    material: '100% Cotton Denim (Sample)',
    fit: 'Straight Fit',
    condition: 'Good',
    measurements: { waist: '29 in (Sample)', hips: '38 in (Sample)', length: '39 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: Light natural fade at hem.',
    stock: 1,
    isFeatured: true,
    isNewArrival: false,
    isBestSeller: true,
    isDemo: true,
    tags: ['everyday-casual', 'vintage-vibes', 'demo'],
  },
  {
    name: 'Floral Wrap Dress',
    sku: 'TMF-DEMO-011',
    brand: 'Sample Resort',
    category: catMap['Dresses'],
    subcategory: 'Wrap Dresses',
    sellingPrice: 549,
    originalPrice: 1299,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Flattering wrap silhouette with adjustable waist tie and flutter sleeves.',
    images: [
      { url: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['S', 'M'],
    color: 'Cream Floral',
    material: 'Rayon Crepe (Sample)',
    fit: 'Wrap Fit',
    condition: 'Like New',
    measurements: { bust: '35 in (Sample)', waist: '28 in (Sample)', length: '42 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No defects.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['everyday-casual', 'party-ready', 'demo'],
  },
  {
    name: 'Sage Green Casual Top',
    sku: 'TMF-DEMO-012',
    brand: 'Sample Essentials',
    category: catMap['Tops & T-shirts'],
    subcategory: 'Knit Tops',
    sellingPrice: 299,
    originalPrice: 649,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Ribbed sage green short-sleeve top suited for daily wear.',
    images: [
      { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['XS', 'S'],
    color: 'Sage Green',
    material: 'Cotton Rib (Sample)',
    fit: 'Slim Fit',
    condition: 'Like New',
    measurements: { bust: '32-34 in (Sample)', length: '21 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No defects.',
    stock: 2,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['everyday-casual', 'minimal-chic', 'best-deals', 'demo'],
  },
  {
    name: 'Vintage Cardigan',
    sku: 'TMF-DEMO-013',
    brand: 'Sample Knitwear',
    category: catMap['Jackets & Outerwear'],
    subcategory: 'Cardigans',
    sellingPrice: 499,
    originalPrice: 1199,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Soft button-front knit cardigan in warm oatmeal tone.',
    images: [
      { url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M', 'L'],
    color: 'Oatmeal Beige',
    material: 'Cotton Acrylic Knit (Sample)',
    fit: 'Relaxed Knit',
    condition: 'Good',
    measurements: { bust: '39 in (Sample)', length: '24 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: Very light knit texture consistent with gentle wear.',
    stock: 1,
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    isDemo: true,
    tags: ['vintage-vibes', 'best-deals', 'demo'],
  },
  {
    name: 'Elegant Satin Blouse',
    sku: 'TMF-DEMO-014',
    brand: 'Sample Office',
    category: catMap['Tops & T-shirts'],
    subcategory: 'Blouses',
    sellingPrice: 449,
    originalPrice: 1099,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Smooth satin-finish blouse with neat cuffs, suitable for office or evening wear.',
    images: [
      { url: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['S', 'M'],
    color: 'Champagne',
    material: 'Satin Polyester (Sample)',
    fit: 'Regular Fit',
    condition: 'Like New',
    measurements: { bust: '35 in (Sample)', length: '23.5 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No pulls or snags.',
    stock: 1,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['office-wear', 'party-ready', 'best-deals', 'demo'],
  },
  {
    name: 'Printed Summer Skirt',
    sku: 'TMF-DEMO-015',
    brand: 'Sample Casual',
    category: catMap['Skirts'],
    subcategory: 'Printed Skirts',
    sellingPrice: 349,
    originalPrice: 799,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Breezy printed summer skirt with subtle flare and side zip.',
    images: [
      { url: 'https://images.unsplash.com/photo-1577900232427-18219b9166a0?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['S', 'M'],
    color: 'Sage Floral',
    material: 'Cotton Lawn (Sample)',
    fit: 'Flared',
    condition: 'Excellent',
    measurements: { waist: '28 in (Sample)', length: '28 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No defects.',
    stock: 1,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    isDemo: true,
    tags: ['everyday-casual', 'best-deals', 'demo'],
  },
  {
    name: 'Casual Denim Shirt',
    sku: 'TMF-DEMO-016',
    brand: 'Sample Denim',
    category: catMap['Tops & T-shirts'],
    subcategory: 'Denim Shirts',
    sellingPrice: 499,
    originalPrice: 1199,
    originalPriceVerified: true,
    description:
      'Sample Demo Inventory: Soft chambray denim button-down shirt that works solo or layered over tees.',
    images: [
      { url: 'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=900&q=80', isMain: true },
      { url: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=900&q=80', isMain: false },
    ],
    sizes: ['M', 'L'],
    color: 'Chambray Blue',
    material: '100% Cotton Chambray (Sample)',
    fit: 'Relaxed',
    condition: 'Excellent',
    measurements: { bust: '38 in (Sample)', length: '26 in (Sample)', notes: 'Illustrative sample measurements' },
    defects: 'Sample data: No visible wear.',
    stock: 1,
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    isDemo: true,
    tags: ['everyday-casual', 'vintage-vibes', 'best-deals', 'demo'],
  },
];

const DEMO_BLOG_POSTS = [
  {
    title: 'How to Style Boutique Clothing for Everyday Looks',
    category: 'Boutique Styling',
    excerpt:
      'Simple ways to mix curated dresses, vintage denim, and neutral basics into wearable daily outfits.',
    content:
      'Start with one standout curated item, such as a vintage denim jacket or a pleated midi skirt, and balance it with solid basics in cream, white, or charcoal. Checking flat-lay garment measurements helps you achieve the exact relaxed or tailored fit you prefer.',
    coverImage: {
      url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80',
    },
    isPublished: true,
  },
  {
    title: 'Building a Minimal Capsule Wardrobe on a Budget',
    category: 'Capsule Wardrobe',
    excerpt:
      'Choose versatile tops, tailored trousers, and a reliable layer that pair easily across seasons.',
    content:
      'A thoughtful capsule wardrobe focuses on fabric, fit, and color harmony rather than quantity. Neutral tones like cream, beige, sage green, and black allow 8 to 10 well-chosen pieces to create weeks of cohesive outfits.',
    coverImage: {
      url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80',
    },
    isPublished: true,
  },
  {
    title: 'Why Choosing Curated Boutique Fashion Matters',
    category: 'Sustainable Fashion',
    excerpt:
      'Extending the life of existing garments reduces textile waste and lowers demand for fast production.',
    content:
      'Every garment already carries water, energy, and craftsmanship. Choosing thoughtfully curated boutique clothing keeps quality fabrics in circulation longer while making well-made pieces accessible at lower prices.',
    coverImage: {
      url: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80',
    },
    isPublished: true,
  },
  {
    title: 'How to Care for Curated and Vintage Fabrics',
    category: 'Garment Care',
    excerpt:
      'Gentle washing, air-drying, and proper hanger storage keep delicate boutique finds looking crisp.',
    content:
      'Wash curated cotton, linen, and satin items in cold water on a gentle cycle or by hand, avoid harsh bleach, and dry in shade. Use padded or wooden hangers for blazers and structured dresses to preserve shoulder shape.',
    coverImage: {
      url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80',
    },
    isPublished: true,
  },
];

const seedDemoCategories = async () => {
  const catMap = {};
  let inserted = 0;
  for (const cat of CATEGORIES) {
    let doc = await Category.findOne({ name: cat.name });
    if (!doc) {
      doc = await Category.create(cat);
      inserted += 1;
    }
    catMap[cat.name] = doc._id;
  }
  return { catMap, inserted };
};

const seedDemoProducts = async () => {
  const { catMap } = await seedDemoCategories();
  const demoProducts = buildDemoProducts(catMap);
  let inserted = 0;
  for (const item of demoProducts) {
    const exists = await Product.findOne({ sku: item.sku });
    if (!exists) {
      await Product.create(item);
      inserted += 1;
    } else {
      let dirty = false;
      if (
        (exists.images?.length || 0) < 2 ||
        exists.images?.some((img) => img.url && img.url.includes('photo-1583391733956-6c78276477e2'))
      ) {
        exists.images = item.images;
        dirty = true;
      }
      if (exists.isDemo && !exists.originalPrice && item.originalPrice) {
        exists.originalPrice = item.originalPrice;
        exists.originalPriceVerified = true;
        dirty = true;
      }
      if (dirty) {
        await exists.save();
      }
    }
  }
  return { inserted, totalDemo: demoProducts.length };
};

const seedDemoCatalog = async ({ onlyIfEmpty = false } = {}) => {
  await StoreSettings.getSingleton();

  if (onlyIfEmpty) {
    const [catCount, prodCount] = await Promise.all([
      Category.countDocuments(),
      Product.countDocuments(),
    ]);
    if (catCount > 0 || prodCount > 0) {
      return { skipped: true };
    }
  }

  const { catMap, inserted: categoriesInserted } = await seedDemoCategories();
  const { inserted: productsInserted } = await seedDemoProducts();

  for (const post of DEMO_BLOG_POSTS) {
    await BlogPost.findOneAndUpdate(
      { title: post.title },
      { $setOnInsert: post },
      { upsert: true, new: true }
    );
  }

  const futureDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  await Coupon.findOneAndUpdate(
    { code: 'MEOW10' },
    {
      $setOnInsert: {
        code: 'MEOW10',
        description: 'Sample demo coupon: 10% off orders above ₹499',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 499,
        maxDiscount: 300,
        expiresAt: futureDate,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  return {
    skipped: false,
    categoriesTotal: Object.keys(catMap).length,
    categoriesInserted,
    productsInserted,
    blogCount: DEMO_BLOG_POSTS.length,
  };
};

module.exports = {
  CATEGORIES,
  buildDemoProducts,
  DEMO_BLOG_POSTS,
  seedDemoCategories,
  seedDemoProducts,
  seedDemoCatalog,
};
