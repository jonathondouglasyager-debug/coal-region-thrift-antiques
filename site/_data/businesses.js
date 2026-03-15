const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");

function slugify(str) {
  return str.toLowerCase()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function categorySlug(category) {
  const map = {
    antique_shop: "antique-shops",
    thrift_store: "thrift-stores",
    consignment: "consignment",
    flea_market: "flea-markets",
    vintage_specialty: "vintage-specialty",
    estate_sales: "estate-sales"
  };
  return map[category] || category;
}

function categoryLabel(category) {
  const map = {
    antique_shop: "Antique Shops",
    thrift_store: "Thrift Stores",
    consignment: "Consignment Shops",
    flea_market: "Flea Markets",
    vintage_specialty: "Vintage & Specialty",
    estate_sales: "Estate Sales & Auctions"
  };
  return map[category] || category;
}

function categorySchemaType(category) {
  const map = {
    antique_shop: "Store",
    thrift_store: "Store",
    consignment: "Store",
    flea_market: "LocalBusiness",
    vintage_specialty: "Store",
    estate_sales: "LocalBusiness"
  };
  return map[category] || "LocalBusiness";
}

module.exports = function() {
  const dataDir = path.join(__dirname, "../../data");

  const mainCsv = fs.readFileSync(path.join(dataDir, "thrift-antiques-businesses.csv"), "utf8");
  const mainRecords = parse(mainCsv, { columns: true, skip_empty_lines: true, trim: true, relax_column_count: true });

  const businesses = mainRecords
    .filter(b => {
      if (!b.name || !b.name.trim()) return false;
      return true;
    })
    .map(b => {
      const slug = slugify(b.name);
      const catSlug = categorySlug(b.category);
      const url = `/${catSlug}/${slug}/`;

      return {
        name: b.name,
        slug,
        category: b.category,
        categorySlug: catSlug,
        categoryLabel: categoryLabel(b.category),
        schemaType: categorySchemaType(b.category),
        address: b.address,
        city: b.city,
        citySlug: slugify(b.city),
        zip: b.zip,
        phone: b.phone,
        email: b.email || "",
        website: b.website || "",
        lat: b.lat || "",
        lng: b.lng || "",
        google_rating: b.google_rating ? parseFloat(b.google_rating) : null,
        google_review_count: b.google_review_count ? parseInt(b.google_review_count) : 0,
        google_maps_url: b.google_maps_url || "",
        url,
        premium: parseInt(b.tier) === 2,
        premiumPhotos: [],
        premiumTagline: null,
        premiumDescription: null,
        premiumTestimonials: [],
        premiumBadges: [],
        premiumDirector: null,
        premiumSocial: null,
        premiumHours: null,
        premiumServices: null,
        notes: b.notes || "",
        services: buildServices(b)
      };
    })
    .sort((a, b) => {
      if (a.premium && !b.premium) return -1;
      if (!a.premium && b.premium) return 1;
      return a.name.localeCompare(b.name);
    });

  // Group by category
  const byCategory = {};
  for (const b of businesses) {
    if (!byCategory[b.categorySlug]) {
      byCategory[b.categorySlug] = {
        slug: b.categorySlug,
        label: b.categoryLabel,
        items: []
      };
    }
    byCategory[b.categorySlug].items.push(b);
  }

  // Group by city
  const byCity = {};
  for (const b of businesses) {
    const city = b.city;
    if (!byCity[city]) {
      byCity[city] = {
        name: city,
        slug: b.citySlug,
        items: []
      };
    }
    byCity[city].items.push(b);
  }

  const cities = Object.values(byCity)
    .sort((a, b) => b.items.length - a.items.length);

  return {
    all: businesses,
    byCategory,
    byCity,
    cities,
    categories: Object.values(byCategory)
  };
};

function buildServices(business) {
  const services = [];
  const cat = business.category;

  if (cat === "antique_shop") {
    services.push("Antiques");
    services.push("Collectibles");
  } else if (cat === "thrift_store") {
    services.push("Secondhand Clothing");
    services.push("Household Goods");
  } else if (cat === "consignment") {
    services.push("Consignment Sales");
    services.push("Resale");
  } else if (cat === "flea_market") {
    services.push("Flea Market");
    services.push("Outdoor Vendors");
  } else if (cat === "vintage_specialty") {
    services.push("Vintage Items");
    services.push("Specialty Collectibles");
  } else if (cat === "estate_sales") {
    services.push("Estate Sales");
    services.push("Auctions");
  }

  return services;
}
