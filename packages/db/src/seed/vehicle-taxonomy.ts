export const vehicleTaxonomySeed = [
  {
    manufacturer: { slug: 'toyota', name: 'Toyota' },
    model: { slug: 'land-cruiser', name: 'Land Cruiser' },
    bodies: [
      { code: '70', slug: '70', productionYearFrom: 1984, productionYearTo: null },
      { code: '80', slug: '80', productionYearFrom: 1990, productionYearTo: 1997 },
      { code: '100', slug: '100', productionYearFrom: 1998, productionYearTo: 2007 },
      { code: '105', slug: '105', productionYearFrom: 1998, productionYearTo: 2007 },
      { code: '200', slug: '200', productionYearFrom: 2007, productionYearTo: 2021 },
    ],
  },
  {
    manufacturer: { slug: 'toyota', name: 'Toyota' },
    model: { slug: 'land-cruiser-prado', name: 'Land Cruiser Prado' },
    bodies: [
      { code: '95', slug: '95', productionYearFrom: 1996, productionYearTo: 2002 },
      { code: '120', slug: '120', productionYearFrom: 2002, productionYearTo: 2009 },
    ],
  },
  {
    manufacturer: { slug: 'nissan', name: 'Nissan' },
    model: { slug: 'safari', name: 'Safari' },
    bodies: [
      { code: 'Y60', slug: 'y60', productionYearFrom: 1987, productionYearTo: 1997 },
      { code: 'Y61', slug: 'y61', productionYearFrom: 1997, productionYearTo: 2013 },
    ],
  },
  {
    manufacturer: { slug: 'lexus', name: 'Lexus' },
    model: { slug: 'lx', name: 'LX' },
    bodies: [{ code: '470', slug: '470', productionYearFrom: 1998, productionYearTo: 2007 }],
  },
] as const;
