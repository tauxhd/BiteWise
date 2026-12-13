import type { ImageProvider, ImageResult } from './ImageProvider';

export class PexelsProvider implements ImageProvider {
  readonly name = 'pexels';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async searchFood(query: string): Promise<ImageResult | null> {
    if (!this.apiKey) return null;

    try {
      const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape&size=large`;
      const res = await fetch(url, {
        headers: { Authorization: this.apiKey },
      });

      if (!res.ok) return null;
      const data = await res.json() as { photos?: any[] };
      const photo = data.photos?.[0];
      if (!photo) return null;

      return {
        url:      photo.src?.large2x ?? photo.src?.large ?? photo.src?.medium,
        provider: this.name,
        width:    photo.width,
        height:   photo.height,
      };
    } catch {
      return null;
    }
  }
}
