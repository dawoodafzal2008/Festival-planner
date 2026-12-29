const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Weather service failed. Try again.');
  return r.json();
};
const label = (c) => c === 0 ? '☀️ Clear' : c <= 3 ? '⛅ Cloudy' : c <= 48 ? '🌫️ Fog'
  : c <= 67 ? '🌧️ Rain' : c <= 77 ? '❄️ Snow' : c <= 82 ? '🌦️ Showers' : c <= 86 ? '❄️ Snow showers' : '⛈️ Thunderstorm';

export async function getForecast(place, date) {
  const g = await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(place)}`);
  const p = g.results?.[0];
  if (!p) throw new Error('Place not found. Try just the town or city name.');
  const fields = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean';
  const w = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&daily=${fields}&timezone=auto&forecast_days=16`);
  const d = w.daily, i = d.time.indexOf(date);
  if (i < 0) throw new Error('Forecast not available for this date (only the next 16 days).');
  const x = { place: `${p.name}, ${p.country}`, sky: label(d.weather_code[i]),
    max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
    rain: d.precipitation_probability_max[i], wind: d.wind_speed_10m_max[i],
    humidity: d.relative_humidity_2m_mean[i] };
  x.tips = [
    x.rain >= 50 && 'Rain is likely: arrange a covered venue.',
    x.max >= 35 && 'Very hot: provide shade and drinking water.',
    x.wind >= 30 && 'Windy: secure decorations and tents.',
  ].filter(Boolean);
  if (!x.tips.length) x.tips = ['No rain, heat or wind warning. Take normal precautions.'];
  return x;
}
