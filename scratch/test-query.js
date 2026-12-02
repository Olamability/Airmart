const { createClient } = require('@sanity/client');

const client = createClient({
  projectId: 'w64nxh50',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
});

const MARKETPLACE_PRODUCTS_GROQ = `
*[_type == "product" && vendor->status == "approved" && status in ["available", "new", "hot", "sale"] 
    && (!defined($variant) || $variant == "all" || variant == $variant)
    && (!defined($vendorId) || vendor._ref == $vendorId)
] | order(isfeatured desc, _createdAt desc) {
    _id,
    _type,
    title,
    slug,
    description,
    price,
    discount,
    stock,
    status,
    isNew,
    variant,
    isfeatured,
    brand->{ _id, title, slug },
    categories[]->{ _id, title, slug },
    vendor->{ _id, businessName, slug, logo, status, description },
    image
}
`;

async function run() {
  const products = await client.fetch(MARKETPLACE_PRODUCTS_GROQ, { variant: 'all', vendorId: null });
  console.log('Fetched products with current GROQ:', products.length);
  console.log('Titles:', products.map(p => ({ title: p.title, status: p.status, vendor: p.vendor?.businessName })));
}

run().catch(console.error);
