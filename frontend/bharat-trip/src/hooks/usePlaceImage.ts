import { useEffect, useState } from "react";
import coorgImg from "@/assets/dest-coorg.jpg";
import goaImg from "@/assets/dest-goa.jpg";
import hampiImg from "@/assets/dest-hampi.jpg";
import himalayasImg from "@/assets/dest-himalayas.jpg";
import jaipurImg from "@/assets/dest-jaipur.jpg";
import keralaImg from "@/assets/dest-kerala.jpg";
import ladakhImg from "@/assets/dest-ladakh.jpg";
import munnarImg from "@/assets/dest-munnar.jpg";
import rishikeshImg from "@/assets/dest-rishikesh.jpg";
import varanasiImg from "@/assets/dest-varanasi.jpg";
import winterManaliImg from "@/assets/hero-winter-manali.jpg";
import winterGulmargImg from "@/assets/hero-winter-gulmarg.jpg";
import winterShimlaImg from "@/assets/hero-winter-shimla.jpg";
import winterAuliImg from "@/assets/hero-winter-auli.jpg";

const FALLBACK_POOL = [
  himalayasImg,
  ladakhImg,
  jaipurImg,
  munnarImg,
  rishikeshImg,
  hampiImg,
  keralaImg,
  coorgImg,
  varanasiImg,
  goaImg,
  winterManaliImg,
  winterGulmargImg,
  winterShimlaImg,
  winterAuliImg,
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getFallbackPlaceImage(name = "", category = "", city = ""): string {
  const combined = `${name} ${category} ${city}`.toLowerCase();

  if (/leh|ladakh|pangong|nubra|khardung|shanti stupa/.test(combined)) return ladakhImg;
  if (/manali|solang|rohtang|hidimba|hadimba/.test(combined)) return winterManaliImg;
  if (/gulmarg|kashmir|pahalgam|sonamarg/.test(combined)) return winterGulmargImg;
  if (/shimla|kufri|mall road/.test(combined)) return winterShimlaImg;
  if (/auli|joshimath|nanda devi/.test(combined)) return winterAuliImg;
  if (/palace|fort|mahal|heritage|museum|haveli|jaipur/.test(combined)) {
    return hashString(name) % 2 === 0 ? jaipurImg : hampiImg;
  }
  if (/temple|monastery|gompa|stupa|ghat|aarti|spiritual|ashram|mosque|church/.test(combined)) {
    return hashString(name) % 2 === 0 ? rishikeshImg : varanasiImg;
  }
  if (/beach|coast|sea|island|goa/.test(combined)) return goaImg;
  if (/backwater|lake|river|boat|kerala/.test(combined)) return keralaImg;
  if (/tea|coffee|hill|waterfall|garden|park|forest|nature|munnar|coorg/.test(combined)) {
    return hashString(name) % 2 === 0 ? munnarImg : coorgImg;
  }
  if (/mountain|snow|peak|valley|trek|pass/.test(combined)) return himalayasImg;

  return FALLBACK_POOL[hashString(`${name}:${city}`) % FALLBACK_POOL.length];
}

const memoryCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string | null>>();

const CACHE_PREFIX = "gotripo_place_img_v1:";

function readStorageCache(key: string): string | null {
  try {
    return sessionStorage.getItem(CACHE_PREFIX + key);
  } catch {
    return null;
  }
}

function writeStorageCache(key: string, value: string) {
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, value);
  } catch {
    // Ignore storage quota errors
  }
}

async function queryWikipediaImage(searchQuery: string): Promise<string | null> {
  if (!searchQuery.trim()) return null;
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      searchQuery
    )}&gsrlimit=4&prop=pageimages&piprop=thumbnail&pithumbsize=800&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
    pages.sort((a: any, b: any) => (a.index ?? 99) - (b.index ?? 99));

    for (const page of pages as any[]) {
      const src = page?.thumbnail?.source;
      if (
        typeof src === "string" &&
        !/(\.svg|flag_of|locator|location_map|coat_of_arms|disambig)/i.test(src)
      ) {
        return src;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function resolvePlaceImage(name: string, city?: string): Promise<string | null> {
  const cleanName = name
    .replace(/^(visit|explore|lunch at|dinner at|breakfast at|walk around|stroll through)\s+/i, "")
    .trim();
  const cacheKey = `${cleanName.toLowerCase()}|${(city || "").trim().toLowerCase()}`;

  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey) || null;
  }
  const stored = readStorageCache(cacheKey);
  if (stored) {
    memoryCache.set(cacheKey, stored);
    return stored;
  }

  if (inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey)!;
  }

  const promise = (async () => {
    const queries = city && !cleanName.toLowerCase().includes(city.toLowerCase())
      ? [`${cleanName} ${city}`, cleanName]
      : [cleanName];

    for (const q of queries) {
      const found = await queryWikipediaImage(q);
      if (found) {
        memoryCache.set(cacheKey, found);
        writeStorageCache(cacheKey, found);
        return found;
      }
    }
    return null;
  })().finally(() => {
    inflightRequests.delete(cacheKey);
  });

  inflightRequests.set(cacheKey, promise);
  return promise;
}

export function usePlaceImage({
  name,
  city,
  category,
  existingUrl,
}: {
  name?: string;
  city?: string;
  category?: string;
  existingUrl?: string;
}) {
  const cleanExisting = existingUrl && !existingUrl.includes("photo-1548013146-72479768bbaa") ? existingUrl : "";
  const fallback = getFallbackPlaceImage(name || "", category || "", city || "");
  const [src, setSrc] = useState<string>(cleanExisting || fallback);

  useEffect(() => {
    let active = true;
    const immediate = cleanExisting || getFallbackPlaceImage(name || "", category || "", city || "");
    setSrc(immediate);

    if (cleanExisting || !name) return;

    resolvePlaceImage(name, city).then((resolved) => {
      if (active && resolved) {
        setSrc(resolved);
      }
    });

    return () => {
      active = false;
    };
  }, [name, city, category, cleanExisting]);

  const handleError = () => {
    if (src !== fallback) {
      setSrc(fallback);
    }
  };

  return { src, fallback, handleError };
}

