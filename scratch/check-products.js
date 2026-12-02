const { createClient } = require('@sanity/client');

const client = createClient({
  projectId: 'w64nxh50',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
});

async function run() {
  const query = `*[_type == "product"]{
    _id,
    title,
    status,
    variant,
    vendor,
    "vendorStatus": vendor->status,
    "vendorResolved": vendor->{ _id, businessName, status }
  }`;
  const res = await client.fetch(query);
  console.log(JSON.stringify(res, null, 2));
}

run().catch(console.error);
