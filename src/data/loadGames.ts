import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

export interface GameRecord {
  external_id: string;
  title: string;
  genre: string;
  platform: string;
  release_date: string;
  price: number;
  publisher_name: string;
  age_rating: string;
  rating: number;
  description: string;
  cover_image_url: string;
}

export function loadGames(): GameRecord[] {
  const file = path.join(__dirname, "../../data/games.csv");
  const rows = parse(fs.readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  return rows.map((r, i) => {
    const price = Number(r.price);
    const rating = Number(r.rating);
    if (!r.external_id || Number.isNaN(price) || Number.isNaN(rating)) {
      throw new Error(`games.csv row ${i + 2} is invalid`);
    }
    return { ...r, price, rating } as GameRecord;
  });
}
