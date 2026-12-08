const Category = require('../src/models/Category');
const Product = require('../src/models/Product');
const products = require('../data/sampleProducts.json');
const slugify = require('../src/utils/slugify');
const { lockCategory, transaction } = require('../src/utils/categoryLink');
const runSeed = require('./runSeed');

runSeed(async () => {
  for (const { category, ...sample } of products) {
    if (await Product.exists({ itemCode: sample.itemCode })) continue;
    await transaction(async session => {
      const match = await Category.findOne({ slug: category }).session(session);
      if (!match) throw new Error('Run npm run seed:categories first');
      await lockCategory(match.id, session);
      const now = new Date();
      // TODO: replace the catalog's zero-price placeholder with an approved price in the admin panel.
      await Product.updateOne({ itemCode: sample.itemCode }, { $setOnInsert: {
        ...sample, category: match.id, slug: slugify(sample.name + '-' + sample.itemCode),
        stock: 0, isActive: false, createdAt: now, updatedAt: now
      } }, { upsert: true, session, timestamps: false });
    });
  }
  console.log('Sample products are ready. Set price and stock before enabling.');
});
