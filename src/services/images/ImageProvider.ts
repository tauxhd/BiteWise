export interface ImageResult {
  url: string;
  provider: string;
  width?: number;
  height?: number;
}

export interface ImageProvider {
  readonly name: string;
  searchFood(query: string): Promise<ImageResult | null>;
}
