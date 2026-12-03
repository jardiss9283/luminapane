// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import type { TKey } from "../i18n/translations";
import type { WidgetProps } from "./types";

interface Place {
  latitude: number;
  longitude: number;
  name: string;
}

const places = new Map<string, Place>();

/** Open-Meteo: free, no API key. */
async function geocode(city: string): Promise<Place> {
  const key = city.toLowerCase();
  const cached = places.get(key);
  if (cached) return cached;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("geocoding failed");
  const data = (await res.json()) as { results?: Place[] };
  const hit = data.results?.[0];
  if (!hit) throw new Error("city not found");
  const place = { latitude: hit.latitude, longitude: hit.longitude, name: hit.name };
  places.set(key, place);
  return place;
}

async function currentWeather(place: Place): Promise<{ temperature_2m: number; weather_code: number }> {
  const unit = navigator.language === "en-US" ? "&temperature_unit=fahrenheit" : "";
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto${unit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("forecast failed");
  const data = (await res.json()) as { current?: { temperature_2m: number; weather_code: number } };
  if (!data.current) throw new Error("no current weather");
  return data.current;
}

/** WMO weather codes, grouped. */
function weatherKey(code: number): TKey {
  if (code === 0) return "weather.clear";
  if (code <= 2) return "weather.partly";
  if (code === 3) return "weather.overcast";
  if (code === 45 || code === 48) return "weather.fog";
  if (code >= 51 && code <= 57) return "weather.drizzle";
  if (code >= 61 && code <= 67) return "weather.rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "weather.snow";
  if (code >= 80 && code <= 82) return "weather.showers";
  if (code >= 95) return "weather.thunder";
  return "weather.overcast";
}

type State = { temp: number; code: number; place: string } | "error" | null;

export default function WeatherWidget({ settings }: WidgetProps) {
  const { t } = useI18n();
  const city = settings.weatherCity.trim();
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    setState(null);
    if (!city) return;
    let cancelled = false;
    const load = async () => {
      try {
        const place = await geocode(city);
        const now = await currentWeather(place);
        if (!cancelled) setState({ temp: now.temperature_2m, code: now.weather_code, place: place.name });
      } catch {
        if (!cancelled) setState("error");
      }
    };
    void load();
    const id = window.setInterval(load, 15 * 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [city]);

  if (!city) {
    return (
      <div className="dock-clock">
        <span className="dock-date">{t("widget.weather.setCity")}</span>
      </div>
    );
  }
  if (state === "error") {
    return (
      <div className="dock-clock">
        <span className="dock-date">{t("widget.weather.unavailable")}</span>
      </div>
    );
  }
  if (!state) return null;
  return (
    <div className="dock-clock" title={state.place}>
      <span className="dock-time">{Math.round(state.temp)}°</span>
      <span className="dock-date">{t(weatherKey(state.code))}</span>
    </div>
  );
}
