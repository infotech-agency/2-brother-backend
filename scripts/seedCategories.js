const Category = require('../src/models/Category');
const names = require('../data/categories.json');
const slugify = require('../src/utils/slugify');
const runSeed = require('./runSeed');

runSeed(async () => {
  for (const name of names) {
    const slug = slugify(name);
    const now = new Date();
    await Category.updateOne({ slug }, { $setOnInsert: { slug, name, isActive: true, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false });
  }
  console.log('Catalog categories are ready');
});
