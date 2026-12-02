const { createClient } = require('@sanity/client');

const client = createClient({
  projectId: 'w64nxh50',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
});

async function run() {
  const products = await client.fetch('*[_type == "product"]{ _id, title, image, imageUrl }');
  console.log(JSON.stringify(products, null, 2));
}

run().catch(console.error);
