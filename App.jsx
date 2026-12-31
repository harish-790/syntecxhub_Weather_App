import { useState, useEffect } from "react";

// Turns Open-Meteo weather codes into words
function describe(code) {
  if (code === 0) return "Clear ☀️";
  if (code <= 3) return "Cloudy ⛅";
  if (code <= 48) return "Fog 🌫️";
  if (code <= 67) return "Rain 🌧️";
  if (code <= 77) return "Snow ❄️";
  if (code <= 82) return "Showers 🌦️";
  if (code <= 86) return "Snow showers 🌨️";
  return "Thunderstorm ⛈️";
}

async function getJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("The weather service didn’t respond. Try again.");
  return res.json();
}

export default function App() {
  const [text, setText] = useState("");
  const [search, setSearch] = useState({ city: "Hyderabad" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      setData(null);
      try {
        const geo = await getJson(
          `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(search.city)}`,
          controller.signal
        );
        const place = geo.results?.[0];
        if (!place) throw new Error("City not found. Check the spelling.");
        const weather = await getJson(
          `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
            "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
            "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto",
          controller.signal
        );
        setData({ place, weather });
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err instanceof TypeError ? "No connection. Check your internet." : err.message);
      }
      setLoading(false);
    }
    load();
    return () => controller.abort();
  }, [search]);

  const submit = (e) => {
    e.preventDefault();
    if (text.trim()) setSearch({ city: text.trim() });
  };

  return (
    <main>
      <h1>Weather App</h1>
      <form onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter a city" aria-label="City" />
        <button>Search</button>
      </form>

      {loading && <p>Loading weather…</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {data && (
        <>
          <section className="now">
            <h2>{data.place.name}, {data.place.country}</h2>
            <p className="temp">{Math.round(data.weather.current.temperature_2m)}°C</p>
            <p>{describe(data.weather.current.weather_code)}</p>
            <p>
              Humidity {data.weather.current.relative_humidity_2m}%, wind {data.weather.current.wind_speed_10m} km/h
            </p>
          </section>
          <section>
            <h2>7-day forecast</h2>
            <ul>
              {data.weather.daily.time.map((day, i) => (
                <li key={day}>
                  <span>{new Date(`${day}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}</span>
                  <span>{describe(data.weather.daily.weather_code[i])}</span>
                  <span>
                    {Math.round(data.weather.daily.temperature_2m_max[i])}° / {Math.round(data.weather.daily.temperature_2m_min[i])}°
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <small>Weather data by Open-Meteo.com</small>
    </main>
  );
}
