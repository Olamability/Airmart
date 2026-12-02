const { createClient } = require('@sanity/client');

const client = createClient({
  projectId: 'w64nxh50',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
});

async function run() {
  const allProducts = await client.fetch('*[_type == "product"]{ _id, title, status, variant, vendor->{ _id, businessName, status }, categories[]->{ _id, title, slug } }');
  console.log('Total Products in Sanity:', allProducts.length);
  console.log('Sample Products:', JSON.stringify(allProducts, null, 2));

  const allVendors = await client.fetch('*[_type == "vendor"]{ _id, businessName, status }');
  console.log('Total Vendors in Sanity:', allVendors.length);
  console.log('Vendors:', JSON.stringify(allVendors, null, 2));
}

run().catch(console.error);
