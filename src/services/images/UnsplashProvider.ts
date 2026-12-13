import type { ImageProvider, ImageResult } from './ImageProvider';

export class UnsplashProvider implements ImageProvider {
  readonly name = 'unsplash';
  private readonly accessKey: string;

  constructor(accessKey: string) {
    this.accessKey = accessKey;
  }

  async searchFood(query: string): Promise<ImageResult | null> {
    if (!this.accessKey) return null;

    try {
      const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape&content_filter=high`;
      const res = await fetch(url, {
        headers: { Authorization: `Client-ID ${this.accessKey}` },
      });

      if (!res.ok) return null;
      const data = await res.json() as { results?: any[] };
      const photo = data.results?.[0];
      if (!photo) return null;

      return {
        url:      photo.urls?.regular ?? photo.urls?.full,
        provider: this.name,
        width:    photo.width,
        height:   photo.height,
      };
    } catch {
      return null;
    }
  }
}
