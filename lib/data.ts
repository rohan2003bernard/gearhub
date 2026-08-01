export type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  category: 'Motorcycle' | 'Car';
  price_usd: number;
  mileage: number;
  torque_nm: number;
  horsepower: number;
  seat_height_mm?: number;
  weight_kg: number;
  features: string[];
  image_url: string;
};

export const SAMPLE_VEHICLES: Vehicle[] = [
  {
    id: 'v1',
    make: 'Yamaha',
    model: 'MT-07',
    year: 2023,
    category: 'Motorcycle',
    price_usd: 7899,
    mileage: 1200,
    torque_nm: 67,
    horsepower: 73,
    seat_height_mm: 805,
    weight_kg: 184,
    features: ['ABS', 'Digital Display'],
    image_url: 'https://picsum.photos/seed/mt07/400/300',
  },
  {
    id: 'v2',
    make: 'Kawasaki',
    model: 'Ninja 400',
    year: 2022,
    category: 'Motorcycle',
    price_usd: 5299,
    mileage: 3400,
    torque_nm: 38,
    horsepower: 49,
    seat_height_mm: 785,
    weight_kg: 168,
    features: ['ABS', 'Slipper Clutch'],
    image_url: 'https://picsum.photos/seed/ninja400/400/300',
  },
  {
    id: 'v3',
    make: 'Honda',
    model: 'Civic Type R',
    year: 2024,
    category: 'Car',
    price_usd: 44795,
    mileage: 50,
    torque_nm: 420,
    horsepower: 315,
    weight_kg: 1437,
    features: ['Turbocharged', 'Manual Transmission', 'Brembo Brakes'],
    image_url: 'https://picsum.photos/seed/typer/400/300',
  },
  {
    id: 'v4',
    make: 'BMW',
    model: 'S1000RR',
    year: 2023,
    category: 'Motorcycle',
    price_usd: 18295,
    mileage: 800,
    torque_nm: 113,
    horsepower: 205,
    seat_height_mm: 824,
    weight_kg: 197,
    features: ['ABS Pro', 'Quickshifter', 'Cruise Control', 'Traction Control'],
    image_url: 'https://picsum.photos/seed/s1000rr/400/300',
  },
  {
    id: 'v5',
    make: 'Toyota',
    model: 'GR86',
    year: 2023,
    category: 'Car',
    price_usd: 28400,
    mileage: 5500,
    torque_nm: 250,
    horsepower: 228,
    weight_kg: 1275,
    features: ['RWD', 'Manual Transmission', 'Track Mode'],
    image_url: 'https://picsum.photos/seed/gr86/400/300',
  },
  {
    id: 'v6',
    make: 'Ducati',
    model: 'Panigale V4',
    year: 2022,
    category: 'Motorcycle',
    price_usd: 24495,
    mileage: 2100,
    torque_nm: 124,
    horsepower: 210,
    seat_height_mm: 850,
    weight_kg: 198,
    features: ['Cornering ABS', 'Slide Control', 'Ohlins Suspension'],
    image_url: 'https://picsum.photos/seed/panigale/400/300',
  }
];

export const MARKET_TRENDS = [
  { month: 'Jan', avgPrice: 12000 },
  { month: 'Feb', avgPrice: 11800 },
  { month: 'Mar', avgPrice: 11500 },
  { month: 'Apr', avgPrice: 11600 },
  { month: 'May', avgPrice: 11200 },
  { month: 'Jun', avgPrice: 11000 },
  { month: 'Jul', avgPrice: 10800 },
  { month: 'Aug', avgPrice: 10500 },
  { month: 'Sep', avgPrice: 10300 },
  { month: 'Oct', avgPrice: 10200 },
  { month: 'Nov', avgPrice: 9900 },
  { month: 'Dec', avgPrice: 9500 },
];
