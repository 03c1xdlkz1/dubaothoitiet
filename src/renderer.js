const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const STORAGE = {
  locations: 'weather.locations',
  settings: 'weather.settings',
  cache: 'weather.cache.',
  history: 'weather.history',
  playlist: 'weather.playlist'
};
const DEFAULT_LOCATION = { id: 'hanoi', name: 'Hà Nội', country: 'Việt Nam', latitude: 21.0285, longitude: 105.8542, favorite: true, nickname: 'Nhà' };
const DEFAULT_SETTINGS = {
  temperature: 'celsius', wind: 'kmh', precipitation: 'mm', theme: 'auto',
  language: 'vi', alerts: true, autoLocation: false, compact: false
};
const translations = {
  en: {
    navWeather: 'Weather', navMap: 'Weather map', navMusic: 'Music', navHistory: 'History',
    savedPlaces: 'SAVED PLACES', addPlace: 'Add a place', privacy: 'Your data stays on this device',
    settings: 'Settings', todayOverview: "TODAY'S OVERVIEW", openMaps: 'Open Google Maps', compact: 'Compact',
    feelsLike: 'Feels like', humidity: 'Humidity', wind: 'Wind', rainChance: 'Rain chance',
    hourlyForecast: 'Hourly forecast', nextHours: 'Weather for the next 24 hours', viewHistory: 'View history →',
    twoWeekForecast: '14-day forecast', twoWeekSub: 'Temperature, rain and wind direction',
    temperature: 'Temperature', rain: 'Rainfall', airQuality: 'Air quality', airQualitySub: 'AQI and pollutant levels',
    fineParticles: 'Fine particles', coarseParticles: 'Coarse particles', carbonMonoxide: 'Carbon monoxide', ozone: 'Ozone',
    liveMap: 'LIVE MAP', radarTitle: 'Weather map', radarSub: 'Interactive rain radar and weather layers',
    mapLayer: 'Map layer', mapRain: 'Rain', mapWind: 'Wind', mapClouds: 'Clouds', mapTemp: 'Temperature',
    mapNote: 'The map requires an Internet connection. Location is used to show weather and maps only; it is not sent to the app server.',
    personalAudio: 'YOUR PLAYER', musicTitle: 'Music', musicSub: 'Play music directly from your device',
    chooseMusic: 'Choose MP3 / WAV', nowPlaying: 'NOW PLAYING', playlist: 'Playlist',
    clearPlaylist: 'Clear playlist', weatherMusic: 'Weather-based music', playSuggestion: 'Play suggestion',
    localMusicPrivacy: 'Music is played directly from files you choose; the app does not upload or send them anywhere.',
    yourRecords: 'DATA ON THIS DEVICE', historyTitle: 'Weather history',
    historySub: 'Temperature records for the selected location', preferences: 'PERSONALIZE',
    settingsTitle: 'Settings', settingsSub: 'Adjust your experience', temperatureUnit: 'Temperature unit',
    temperatureUnitSub: 'Celsius or Fahrenheit', windUnit: 'Wind speed unit',
    windUnitSub: 'Kilometers or meters per hour', precipitationUnit: 'Precipitation unit',
    precipitationUnitSub: 'Millimeters or inches', themeSetting: 'Appearance',
    themeSettingSub: 'Automatically adapt to current weather', themeAuto: 'Automatic weather theme',
    themeDark: 'Dark', themeLight: 'Light', language: 'Language', languageSub: 'Interface language',
    alerts: 'Weather alerts', alertsSub: 'Desktop notifications for hazardous weather',
    autoLocation: 'Detect location at startup',
    autoLocationSub: 'Location is used only with your consent and sent to Open-Meteo for forecasts.',
    startup: 'Start with Windows', startupSub: 'Open the app when you sign in to Windows',
    compactMode: 'Compact mode', compactSub: 'Reduce the window to a mini weather/player view',
    widget: 'Desktop widget', widgetSub: 'Keep weather visible on your desktop', showWidget: 'Show widget',
    reminders: 'Smart reminders', shortcuts: 'Global shortcuts', privacyTitle: 'Privacy',
    privacySub: 'No account, ads, or data collection. History, settings and places stay on this device.',
    checkUpdates: 'Check for updates', footerCredits: 'Free weather data',
    searchPlaceholder: 'Search city or country...', locationSaved: 'Place saved',
    noResults: 'No locations found', noHistory: 'No local history yet. Refresh the forecast to save a reading.',
    today: 'Today', now: 'Now', offline: 'Offline — showing saved data', connected: 'Online',
    updated: 'Updated', playlistEmpty: 'Choose audio files to create a playlist.',
    noTracks: 'No songs', aqiGood: 'Good', aqiFair: 'Fair', aqiModerate: 'Moderate',
    aqiPoor: 'Poor', aqiVeryPoor: 'Very poor', reminderRain: 'Bring an umbrella — rain is likely.',
    reminderHeat: 'High UV — seek shade and stay hydrated.', reminderFog: 'Fog is expected — take care on the road.',
    reminderStorm: 'Storm risk — stay tuned to local official alerts.', noReminder: 'No special reminders right now.',
    musicRain: 'Rainy weather — try something acoustic.', musicSunny: 'Sunny weather — an upbeat playlist might fit.',
    musicCloudy: 'Cloudy weather — a relaxed playlist might fit.',
    matchingTracks: 'matching tracks in your playlist', noMoodMatches: 'Name tracks by genre to get a closer match.',
    high: 'High', low: 'Low', trackCount: 'tracks', updated: 'Updated'
  }
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Could not read ${key} from local storage:`, error);
    return fallback;
  }
}
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    showToast(`Không thể lưu dữ liệu trên thiết bị: ${error.message}`);
  }
}

const state = {
  locations: readStorage(STORAGE.locations, [DEFAULT_LOCATION]),
  settings: { ...DEFAULT_SETTINGS, ...readStorage(STORAGE.settings, {}) },
  history: readStorage(STORAGE.history, []),
  playlist: readStorage(STORAGE.playlist, []),
  currentLocation: null,
  weather: null,
  air: null,
  searchMatches: [],
  searchTimer: null,
  searchRequestId: 0,
  currentTrack: 0,
  shuffle: false,
  repeat: false,
  activeLayer: 'rain',
  requestId: 0,
  mapInitialized: false
};
state.currentLocation = state.locations[0] || DEFAULT_LOCATION;

const weatherDescriptions = {
  0: ['Trời quang', 'Quang đãng'], 1: ['Ít mây', 'Ít mây'], 2: ['Có mây rải rác', 'Có mây'],
  3: ['Nhiều mây', 'Nhiều mây'], 45: ['Sương mù', 'Sương mù'], 48: ['Sương mù đóng sương', 'Sương mù'],
  51: ['Mưa phùn nhẹ', 'Mưa phùn'], 53: ['Mưa phùn vừa', 'Mưa phùn'], 55: ['Mưa phùn dày', 'Mưa phùn'],
  56: ['Mưa phùn lạnh nhẹ', 'Mưa lạnh'], 57: ['Mưa phùn lạnh dày', 'Mưa lạnh'],
  61: ['Mưa nhẹ', 'Mưa'], 63: ['Mưa vừa', 'Mưa'], 65: ['Mưa to', 'Mưa to'],
  66: ['Mưa lạnh nhẹ', 'Mưa lạnh'], 67: ['Mưa lạnh to', 'Mưa lạnh'], 71: ['Tuyết nhẹ', 'Tuyết'],
  73: ['Tuyết vừa', 'Tuyết'], 75: ['Tuyết dày', 'Tuyết dày'], 77: ['Mưa tuyết', 'Mưa tuyết'],
  80: ['Mưa rào nhẹ', 'Mưa rào'], 81: ['Mưa rào vừa', 'Mưa rào'], 82: ['Mưa rào to', 'Mưa rào to'],
  85: ['Tuyết rào nhẹ', 'Tuyết rào'], 86: ['Tuyết rào dày', 'Tuyết rào'],
  95: ['Dông', 'Dông'], 96: ['Dông có mưa đá', 'Dông'], 99: ['Dông mưa đá lớn', 'Dông mạnh']
};
const weatherDescriptionsEn = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog',
  51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle', 56: 'Freezing drizzle',
  57: 'Dense freezing drizzle', 61: 'Light rain', 63: 'Moderate rain', 65: 'Heavy rain',
  66: 'Freezing rain', 67: 'Heavy freezing rain', 71: 'Light snow', 73: 'Moderate snow',
  75: 'Heavy snow', 77: 'Snow grains', 80: 'Light rain showers', 81: 'Rain showers',
  82: 'Heavy rain showers', 85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm with hail', 99: 'Severe thunderstorm with hail'
};
function weatherIcon(code, isDay = true) {
  if ([95, 96, 99].includes(code)) return '⛈️';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '🌨️';
  if ([45, 48].includes(code)) return '🌫️';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '🌧️';
  if (code === 0) return isDay ? '☀️' : '🌙';
  if (code === 1) return isDay ? '🌤️' : '☁️';
  if (code === 2) return '⛅';
  return '☁️';
}
function weatherDescription(code) {
  if (state.settings.language === 'en') return weatherDescriptionsEn[code] || 'Changing conditions';
  return (weatherDescriptions[code] || ['Thời tiết thay đổi', 'Có mây'])[0];
}
function formatTemp(value, suffix = true) {
  return `${Math.round(value)}${suffix ? '°' : ''}`;
}
function windValue(value) {
  const speed = state.settings.wind === 'ms' ? value / 3.6 : value;
  return `${Math.round(speed * 10) / 10} ${state.settings.wind === 'ms' ? 'm/s' : 'km/h'}`;
}
function rainValue(value) {
  return `${Math.round(value * 10) / 10} ${state.settings.precipitation === 'inch' ? 'in' : 'mm'}`;
}
function locale() { return state.settings.language === 'en' ? 'en-US' : 'vi-VN'; }
function translate(key, fallback = '') { return translations.en[key] && state.settings.language === 'en' ? translations.en[key] : fallback; }
function localized(key, vietnamese) { return state.settings.language === 'en' ? (translations.en[key] || vietnamese) : vietnamese; }
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add('hidden'), 4200);
}
function saveSettings() { writeStorage(STORAGE.settings, state.settings); }
function placeLabel(place) { return place.nickname || place.name; }
function cacheKey(place) {
  return `${STORAGE.cache}${Number(place.latitude).toFixed(2)}.${Number(place.longitude).toFixed(2)}.${state.settings.temperature}.${state.settings.precipitation}`;
}
function setLoading(loading) { $('#loadingState').classList.toggle('hidden', !loading); }

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error(`Lỗi máy chủ (${response.status})`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function makeForecastUrl(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,uv_index,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,uv_index_max',
    forecast_days: '14',
    timezone: 'auto',
    temperature_unit: state.settings.temperature,
    wind_speed_unit: 'kmh',
    precipitation_unit: state.settings.precipitation
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}
function makeAirUrl(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: 'us_aqi,pm2_5,pm10,carbon_monoxide,ozone',
    hourly: 'us_aqi,pm2_5,pm10,carbon_monoxide,ozone',
    timezone: 'auto',
    forecast_days: '1'
  });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`;
}

async function loadWeather({ silent = false } = {}) {
  const place = state.currentLocation;
  const thisRequest = ++state.requestId;
  $('#errorBanner').classList.add('hidden');
  $('#offlineBanner').classList.add('hidden');
  if (!silent) setLoading(true);
  renderLocations();
  renderPlaceHeading();
  try {
    const [weatherResult, airResult] = await Promise.allSettled([
      fetchJson(makeForecastUrl(place)),
      fetchJson(makeAirUrl(place))
    ]);
    if (thisRequest !== state.requestId) return;
    if (weatherResult.status !== 'fulfilled') throw weatherResult.reason;
    state.weather = weatherResult.value;
    state.air = airResult.status === 'fulfilled' ? airResult.value : null;
    writeStorage(cacheKey(place), { weather: state.weather, air: state.air, savedAt: new Date().toISOString() });
    $('#connectionStatus').classList.remove('offline');
    $('#connectionStatus span').textContent = localized('connected', 'Đang kết nối');
    $('#lastUpdated').textContent = `${localized('updated', 'Cập nhật')} ${new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}`;
    if (!state.air) showToast('Không tải được dữ liệu chất lượng không khí. Dự báo thời tiết vẫn được cập nhật.');
    renderWeather();
    saveHistory();
    updateWidget();
    showWeatherAlert();
  } catch (error) {
    if (thisRequest !== state.requestId) return;
    const cached = readStorage(cacheKey(place), null);
    if (cached?.weather) {
      state.weather = cached.weather;
      state.air = cached.air || null;
      $('#offlineBanner').classList.remove('hidden');
      $('#connectionStatus').classList.add('offline');
      $('#connectionStatus span').textContent = localized('offline', 'Ngoại tuyến');
      $('#lastUpdated').textContent = cached.savedAt ? `${localized('updated', 'Đã lưu')} ${new Date(cached.savedAt).toLocaleString(locale())}` : '';
      renderWeather();
      updateWidget();
      showWeatherAlert();
    } else {
      $('#errorBanner').textContent = `Không tải được dự báo thời tiết: ${error.message}. Kiểm tra kết nối rồi thử lại.`;
      $('#errorBanner').classList.remove('hidden');
      $('#connectionStatus').classList.add('offline');
      $('#connectionStatus span').textContent = localized('offline', 'Ngoại tuyến');
    }
  } finally {
    if (thisRequest === state.requestId) setLoading(false);
  }
}

function renderPlaceHeading() {
  $('#currentCity').textContent = placeLabel(state.currentLocation);
  $('#currentDate').textContent = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#favoriteButton').classList.toggle('active', Boolean(state.currentLocation.favorite));
  $('#favoriteButton').textContent = state.currentLocation.favorite ? '★' : '☆';
}
function renderLocations() {
  const container = $('#savedLocations');
  container.replaceChildren();
  for (const place of state.locations) {
    const button = document.createElement('button');
    button.className = `saved-location${place.id === state.currentLocation.id ? ' active' : ''}`;
    button.type = 'button';
    const marker = document.createElement('span');
    marker.className = 'place-marker';
    marker.textContent = place.id === state.currentLocation.id ? '◉' : '⌖';
    const name = document.createElement('span');
    name.textContent = placeLabel(place);
    button.append(marker, name);
    if (place.favorite) {
      const star = document.createElement('span');
      star.className = 'place-star';
      star.textContent = '★';
      button.append(star);
    }
    button.addEventListener('click', () => selectPlace(place));
    container.append(button);
  }
}
function selectPlace(place) {
  state.currentLocation = place;
  renderLocations();
  loadWeather();
  if (state.mapInitialized) updateMap();
}

function renderWeather() {
  if (!state.weather?.current) return;
  const { current, hourly, daily } = state.weather;
  const code = current.weather_code;
  $('#weatherIcon').textContent = weatherIcon(code, current.is_day === 1);
  $('#weatherDescription').textContent = weatherDescription(code);
  $('#currentTemperature').textContent = `${formatTemp(current.temperature_2m)}°`;
  $('#feelsLike').textContent = `${formatTemp(current.apparent_temperature)}°`;
  $('#humidity').textContent = `${Math.round(current.relative_humidity_2m)}%`;
  $('#windSpeed').textContent = windValue(current.wind_speed_10m);
  $('#rainChance').textContent = `${daily.precipitation_probability_max?.[0] ?? 0}%`;
  $('#uvIndex').textContent = `${Math.round(hourly.uv_index?.[findCurrentHourIndex(hourly)] ?? daily.uv_index_max?.[0] ?? 0)}`;
  $('#todayHighLow').textContent = `${localized('high', 'Cao')} ${formatTemp(daily.temperature_2m_max[0])}° · ${localized('low', 'Thấp')} ${formatTemp(daily.temperature_2m_min[0])}°`;
  $('#currentLocalTime').textContent = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', timeZone: state.weather.timezone }).format(new Date());
  renderHourly(hourly);
  renderDaily(daily);
  renderAir();
  renderHistory();
  renderMapIfVisible();
  updateTheme();
  updateMusicSuggestion();
  updateReminder();
}
function findCurrentHourIndex(hourly) {
  const now = state.weather.current.time.slice(0, 13);
  const index = hourly.time.findIndex((time) => time.slice(0, 13) === now);
  return Math.max(index, 0);
}
function renderHourly(hourly) {
  const container = $('#hourlyForecast');
  container.replaceChildren();
  const currentIndex = findCurrentHourIndex(hourly);
  for (let offset = 0; offset < 24 && currentIndex + offset < hourly.time.length; offset++) {
    const index = currentIndex + offset;
    const item = document.createElement('div');
    item.className = `hour-card${offset === 0 ? ' current' : ''}`;
    const time = document.createElement('small');
    time.textContent = offset === 0 ? localized('now', 'Bây giờ') : hourly.time[index].slice(11, 16);
    const icon = document.createElement('span');
    icon.className = 'hour-icon';
    icon.textContent = weatherIcon(hourly.weather_code[index], Number(hourly.time[index].slice(11, 13)) >= 6 && Number(hourly.time[index].slice(11, 13)) < 18);
    const temperature = document.createElement('strong');
    temperature.textContent = `${formatTemp(hourly.temperature_2m[index])}°`;
    const rain = document.createElement('span');
    rain.className = 'hour-rain';
    rain.textContent = `${hourly.precipitation_probability[index] ?? 0}% · ${rainValue(hourly.precipitation[index] ?? 0)}`;
    const details = document.createElement('span');
    details.className = 'hour-details';
    details.textContent = `UV ${Math.round(hourly.uv_index[index] ?? 0)} · ĐS ${formatTemp(hourly.dew_point_2m[index] ?? 0)}°`;
    item.append(time, icon, temperature, rain, details);
    item.title = `Độ ẩm ${hourly.relative_humidity_2m[index] ?? '--'}% · Điểm sương ${formatTemp(hourly.dew_point_2m[index] ?? 0)}° · UV ${Math.round(hourly.uv_index[index] ?? 0)}`;
    container.append(item);
  }
}
function windDirection(degrees) {
  return ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB'][Math.round((degrees % 360) / 45) % 8];
}
function renderDaily(daily) {
  const container = $('#dailyForecast');
  container.replaceChildren();
  const maxes = daily.temperature_2m_max;
  const mins = daily.temperature_2m_min;
  const min = Math.min(...mins);
  const max = Math.max(...maxes);
  const range = Math.max(max - min, 1);
  const pointsHigh = maxes.map((value, index) => `${(index / (maxes.length - 1)) * 100},${72 - ((value - min) / range) * 55}`);
  const pointsLow = mins.map((value, index) => `${(index / (mins.length - 1)) * 100},${72 - ((value - min) / range) * 55}`);
  const circles = maxes.map((value, index) => `<circle cx="${(index / (maxes.length - 1)) * 100}%" cy="${72 - ((value - min) / range) * 55}" r="2.4" fill="#78a8ff"/>`).join('');
  $('#temperatureChart').innerHTML = `<svg viewBox="0 0 100 82" preserveAspectRatio="none" role="img" aria-label="Biểu đồ nhiệt độ cao và thấp"><polyline points="${pointsHigh.join(' ')}" fill="none" stroke="#78a8ff" stroke-width="1.4" vector-effect="non-scaling-stroke"/><polyline points="${pointsLow.join(' ')}" fill="none" stroke="#75d2bf" stroke-width="1.2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>${circles}</svg>`;
  for (let index = 0; index < daily.time.length; index++) {
    const item = document.createElement('div');
    item.className = 'daily-item';
    const date = document.createElement('small');
    date.textContent = index === 0 ? localized('today', 'Hôm nay') : new Date(`${daily.time[index]}T12:00:00`).toLocaleDateString(locale(), { weekday: 'short' });
    const icon = document.createElement('span');
    icon.className = 'day-icon';
    icon.textContent = weatherIcon(daily.weather_code[index]);
    const temps = document.createElement('div');
    temps.className = 'day-temps';
    temps.innerHTML = `<strong>${formatTemp(maxes[index])}°</strong><span>${formatTemp(mins[index])}°</span>`;
    const rain = document.createElement('span');
    rain.className = 'day-rain';
    rain.textContent = `☂ ${Math.round(daily.precipitation_probability_max[index] ?? 0)}% · ${rainValue(daily.precipitation_sum[index] ?? 0)}`;
    const wind = document.createElement('span');
    wind.className = 'day-wind';
    wind.textContent = `${windDirection(daily.wind_direction_10m_dominant[index] ?? 0)} ${windValue(daily.wind_speed_10m_max[index] ?? 0)}`;
    item.title = `${daily.time[index]} · ${weatherDescription(daily.weather_code[index])} · ${rainValue(daily.precipitation_sum[index] ?? 0)} · UV ${Math.round(daily.uv_index_max[index] ?? 0)}`;
    item.append(date, icon, temps, rain, wind);
    container.append(item);
  }
}
function airQualityDescription(aqi) {
  if (aqi <= 50) return localized('aqiGood', 'Tốt');
  if (aqi <= 100) return localized('aqiFair', 'Khá');
  if (aqi <= 150) return localized('aqiModerate', 'Trung bình');
  if (aqi <= 200) return localized('aqiPoor', 'Kém');
  return localized('aqiVeryPoor', 'Rất kém');
}
function renderAir() {
  const current = state.air?.current;
  const fallback = { us_aqi: null, pm2_5: null, pm10: null, carbon_monoxide: null, ozone: null };
  const air = current || fallback;
  const aqi = Math.round(air.us_aqi ?? 0);
  $('#aqiValue').textContent = current ? aqi : '--';
  $('#aqiLabel').textContent = current ? airQualityDescription(aqi) : 'Chưa có dữ liệu';
  $('#aqiBadge').textContent = current ? `AQI ${aqi} · ${airQualityDescription(aqi)}` : 'AQI --';
  $('#aqiTrack').style.width = current ? `${Math.min(aqi / 3, 100)}%` : '2%';
  $('#pm25').innerHTML = current ? `${Number(air.pm2_5).toFixed(1)} <em>μg/m³</em>` : '--';
  $('#pm10').innerHTML = current ? `${Number(air.pm10).toFixed(1)} <em>μg/m³</em>` : '--';
  $('#carbonMonoxide').innerHTML = current ? `${Number(air.carbon_monoxide).toFixed(0)} <em>μg/m³</em>` : '--';
  $('#ozone').innerHTML = current ? `${Number(air.ozone).toFixed(1)} <em>μg/m³</em>` : '--';
}

function saveHistory() {
  if (!state.weather?.current) return;
  const today = new Date().toISOString().slice(0, 10);
  const entry = {
    date: state.weather.current.time.slice(0, 10) || today,
    locationId: state.currentLocation.id, location: placeLabel(state.currentLocation),
    temperatureCelsius: state.settings.temperature === 'fahrenheit'
      ? (state.weather.current.temperature_2m - 32) * 5 / 9
      : state.weather.current.temperature_2m,
    code: state.weather.current.weather_code
  };
  const index = state.history.findIndex((item) => item.date === today && item.locationId === entry.locationId);
  if (index >= 0) state.history[index] = entry;
  else state.history.push(entry);
  state.history = state.history.slice(-365);
  writeStorage(STORAGE.history, state.history);
  renderHistory();
}
function historyForCurrentLocation() {
  return state.history.filter((entry) => entry.locationId === state.currentLocation.id).slice(-30);
}
function renderHistory() {
  const entries = historyForCurrentLocation();
  const chart = $('#historyChart');
  const list = $('#historyList');
  if (!chart || !list) return;
  if (!entries.length) {
    chart.textContent = localized('noHistory', 'Chưa có lịch sử trên thiết bị. Hãy tải lại dự báo để lưu dữ liệu.');
    chart.style.color = 'var(--muted)';
    list.replaceChildren();
    return;
  }
  chart.style.color = '';
  const temps = entries.map((entry) => entry.temperatureCelsius);
  const min = Math.min(...temps);
  const range = Math.max(Math.max(...temps) - min, 1);
  const points = temps.map((temp, index) => `${(index / Math.max(temps.length - 1, 1)) * 100},${170 - ((temp - min) / range) * 130}`).join(' ');
  const labels = entries.map((entry, index) => `<text x="${(index / Math.max(entries.length - 1, 1)) * 100}%" y="196" fill="#8d99aa" font-size="9" text-anchor="middle">${new Date(`${entry.date}T12:00:00`).toLocaleDateString(locale(), { month: 'short', day: 'numeric' })}</text>`).join('');
  chart.innerHTML = `<svg viewBox="0 0 100 205" preserveAspectRatio="none" role="img" aria-label="Lịch sử nhiệt độ"><polyline points="${points}" fill="none" stroke="#78a8ff" stroke-width="2" vector-effect="non-scaling-stroke"/>${labels}</svg>`;
  list.replaceChildren();
  for (const entry of [...entries].reverse()) {
    const row = document.createElement('div');
    row.className = 'history-row';
    const date = document.createElement('span');
    date.textContent = new Date(`${entry.date}T12:00:00`).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    const description = document.createElement('span');
    description.textContent = weatherDescription(entry.code);
    const temperature = document.createElement('strong');
    const displayedTemperature = state.settings.temperature === 'fahrenheit' ? entry.temperatureCelsius * 9 / 5 + 32 : entry.temperatureCelsius;
    temperature.textContent = `${formatTemp(displayedTemperature)}°`;
    row.append(date, description, temperature);
    list.append(row);
  }
}

function currentAlerts() {
  if (!state.weather) return [];
  const { current, daily } = state.weather;
  const alerts = [];
  if ([95, 96, 99].includes(current.weather_code)) alerts.push(['Dông bão', localized('reminderStorm', 'Có nguy cơ dông bão. Theo dõi cảnh báo chính thức tại địa phương.')]);
  if ((daily.precipitation_probability_max?.[0] ?? 0) >= 70) alerts.push(['Mưa lớn', localized('reminderRain', 'Khả năng mưa cao — hãy mang theo ô.')]);
  if ((daily.uv_index_max?.[0] ?? 0) >= 8) alerts.push(['UV cao', localized('reminderHeat', 'Chỉ số UV cao — tìm bóng râm và uống đủ nước.')]);
  if ([45, 48].includes(current.weather_code)) alerts.push(['Sương mù', localized('reminderFog', 'Có sương mù — chú ý an toàn khi di chuyển.')]);
  return alerts;
}
function showWeatherAlert() {
  const alerts = currentAlerts();
  const box = $('#weatherAlert');
  if (!alerts.length) {
    box.classList.add('hidden');
    return;
  }
  box.textContent = `⚠ ${alerts.map(([title, body]) => `${title}: ${body}`).join(' ')}`;
  box.classList.remove('hidden');
  if (!state.settings.alerts) return;
  const day = new Date().toISOString().slice(0, 10);
  const notified = readStorage('weather.notified', {});
  const toNotify = alerts.filter(([title]) => notified[`${state.currentLocation.id}:${day}:${title}`] !== true);
  for (const [title, body] of toNotify) {
    window.weatherDesktop.notify(`Dự báo thời tiết · ${title}`, `${placeLabel(state.currentLocation)}: ${body}`)
      .catch((error) => showToast(`Không thể gửi thông báo desktop: ${error.message}`));
    notified[`${state.currentLocation.id}:${day}:${title}`] = true;
  }
  writeStorage('weather.notified', notified);
}
function updateReminder() {
  if (!state.weather) return;
  const alerts = currentAlerts();
  $('#reminderText').textContent = alerts.length ? alerts.map(([, message]) => message).join(' ') : localized('noReminder', 'Hiện không có nhắc nhở đặc biệt.');
}
function updateTheme() {
  const mode = state.settings.theme;
  const timezone = state.weather?.timezone;
  const localHour = timezone
    ? Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: timezone }).format(new Date()))
    : new Date().getHours();
  const isDay = localHour >= 6 && localHour < 18;
  const useLight = mode === 'light' || (mode === 'auto' && isDay && (state.weather?.current?.weather_code ?? 3) < 3);
  document.body.classList.toggle('theme-light', useLight);
  $('#themeToggle').textContent = useLight ? '☀' : '☾';
}
function updateMusicSuggestion() {
  if (!state.weather?.current) return;
  const code = state.weather.current.weather_code;
  const key = [95, 96, 99, 51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code) ? 'musicRain' : code < 3 ? 'musicSunny' : 'musicCloudy';
  const viText = key === 'musicRain' ? 'Trời mưa — thử một danh sách nhạc acoustic.' : key === 'musicSunny' ? 'Trời nắng — nhạc sôi động có thể phù hợp.' : 'Trời nhiều mây — nhạc nhẹ nhàng có thể phù hợp.';
  const moods = {
    musicRain: ['acoustic', 'rain', 'lofi', 'chill', 'ambient', 'jazz'],
    musicSunny: ['upbeat', 'happy', 'pop', 'dance', 'sun', 'energetic'],
    musicCloudy: ['calm', 'relax', 'lofi', 'ambient', 'piano']
  };
  const matches = state.playlist.filter((track) => moods[key].some((mood) => track.name.toLowerCase().includes(mood)));
  const suggestion = localized(key, viText);
  $('#musicSuggestion').textContent = matches.length
    ? `${suggestion} ${matches.length} ${localized('matchingTracks', 'bài phù hợp trong danh sách của bạn')}.`
    : `${suggestion} ${localized('noMoodMatches', 'Đặt tên bài hát theo thể loại để gợi ý tự chọn bài phù hợp.')}`;
}
async function updateWidget() {
  if (!state.weather?.current) return;
  try {
    await window.weatherDesktop.setWidgetData({
      temperature: `${formatTemp(state.weather.current.temperature_2m)}°`,
      city: placeLabel(state.currentLocation),
      icon: weatherIcon(state.weather.current.weather_code, state.weather.current.is_day === 1)
    });
  } catch (error) {
    console.error('Could not update desktop widget:', error);
  }
}

async function searchPlaces(query) {
  const requestId = ++state.searchRequestId;
  if (query.trim().length < 2) {
    $('#searchResults').classList.add('hidden');
    return;
  }
  const searchTerm = query.trim();
  try {
    const params = new URLSearchParams({ name: searchTerm, count: '7', language: state.settings.language, format: 'json' });
    const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
    if (requestId !== state.searchRequestId || $('#locationSearch').value.trim() !== searchTerm) return;
    const results = data.results || [];
    state.searchMatches = results;
    const container = $('#searchResults');
    container.replaceChildren();
    if (!results.length) {
      const empty = document.createElement('div');
      empty.className = 'search-result';
      empty.textContent = localized('noResults', 'Không tìm thấy địa điểm');
      container.append(empty);
    } else {
      for (const result of results) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'search-result';
        const name = document.createElement('strong');
        name.textContent = result.name;
        const detail = document.createElement('small');
        detail.textContent = [result.admin1, result.country].filter(Boolean).join(', ');
        button.append(name, detail);
        button.addEventListener('click', () => selectSearchResult(result));
        container.append(button);
      }
    }
    container.classList.remove('hidden');
  } catch (error) {
    if (requestId === state.searchRequestId && $('#locationSearch').value.trim() === searchTerm) {
      showToast(`Không thể tìm địa điểm: ${error.message}`);
    }
  }
}
function selectSearchResult(result) {
  state.searchRequestId++;
  const place = {
    id: `place-${result.id || `${result.latitude.toFixed(2)}-${result.longitude.toFixed(2)}`}`,
    name: result.name,
    country: result.country || '',
    admin1: result.admin1 || '',
    latitude: result.latitude,
    longitude: result.longitude,
    favorite: false,
    nickname: ''
  };
  state.currentLocation = place;
  $('#locationSearch').value = '';
  $('#searchResults').classList.add('hidden');
  renderLocations();
  loadWeather();
  if (state.mapInitialized) updateMap();
}
function saveCurrentPlace(nickname, favorite) {
  const place = { ...state.currentLocation, nickname: nickname.trim(), favorite };
  const existing = state.locations.findIndex((item) => item.id === place.id);
  if (existing >= 0) state.locations[existing] = place;
  else state.locations.push(place);
  state.currentLocation = place;
  writeStorage(STORAGE.locations, state.locations);
  renderLocations();
  renderPlaceHeading();
  $('#locationDialog').classList.add('hidden');
  $('#locationNickname').value = '';
  $('#locationFavorite').checked = false;
  showToast(localized('locationSaved', 'Đã lưu địa điểm.'));
}

function updateMap() {
  const place = state.currentLocation;
  const url = new URL('https://embed.windy.com/embed2.html');
  const params = {
    lat: place.latitude, lon: place.longitude, detailLat: place.latitude, detailLon: place.longitude,
    width: 650, height: 450, zoom: 7, level: 'surface', overlay: state.activeLayer,
    product: 'ecmwf', menu: '', message: 'true', marker: '', calendar: 'now', pressure: '',
    type: 'map', location: 'coordinates', detail: 'true', metricWind: state.settings.wind,
    metricTemp: state.settings.temperature === 'fahrenheit' ? '°F' : '°C'
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  $('#weatherMap').src = url.href;
}
function renderMapIfVisible() {
  if ($('#panel-map').classList.contains('active')) updateMap();
}
function changePanel(name) {
  $$('.panel').forEach((panel) => panel.classList.toggle('active', panel.id === `panel-${name}`));
  $$('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.panel === name));
  if (name === 'map') {
    state.mapInitialized = true;
    updateMap();
  }
  if (name === 'history') renderHistory();
  if (name === 'settings') renderSettings();
}

function renderSettings() {
  $('#temperatureUnit').value = state.settings.temperature;
  $('#windUnit').value = state.settings.wind;
  $('#precipitationUnit').value = state.settings.precipitation;
  $('#themeMode').value = state.settings.theme;
  $('#language').value = state.settings.language;
  $('#alertsEnabled').checked = state.settings.alerts;
  $('#autoLocation').checked = state.settings.autoLocation;
  $('#compactSetting').checked = state.settings.compact;
  document.body.classList.toggle('compact-mode', state.settings.compact);
  window.weatherDesktop.getStartup().then((enabled) => { $('#startupEnabled').checked = enabled; })
    .catch((error) => showToast(`Không đọc được cài đặt khởi động: ${error.message}`));
}
function applyTranslations() {
  $$('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (translations.en[key] && state.settings.language === 'en') element.textContent = translations.en[key];
  });
  $('#locationSearch').placeholder = localized('searchPlaceholder', 'Tìm thành phố, quốc gia...');
  $('#appVersion').textContent = `v${window.appVersion || '1.0.0'}`;
}
function openLocationDialog() {
  $('#locationNickname').value = state.currentLocation.nickname || '';
  $('#locationFavorite').checked = Boolean(state.currentLocation.favorite);
  $('#locationDialog').classList.remove('hidden');
  $('#locationNickname').focus();
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}
function renderPlaylist() {
  const container = $('#playlist');
  container.replaceChildren();
  $('#playlistCount').textContent = `${state.playlist.length} ${localized('trackCount', 'bài hát')}`;
  if (!state.playlist.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-playlist';
    empty.textContent = localized('playlistEmpty', 'Chọn tệp âm thanh để tạo danh sách phát.');
    container.append(empty);
    return;
  }
  state.playlist.forEach((track, index) => {
    const row = document.createElement('div');
    row.className = `playlist-row${index === state.currentTrack ? ' active' : ''}`;
    const number = document.createElement('span');
    number.textContent = index === state.currentTrack && !$('#audioPlayer').paused ? '♫' : String(index + 1).padStart(2, '0');
    const name = document.createElement('strong');
    name.textContent = track.name;
    const duration = document.createElement('small');
    duration.textContent = index === state.currentTrack ? formatDuration($('#audioPlayer').duration) : '';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Xóa bài hát');
    remove.addEventListener('click', (event) => {
      event.stopPropagation();
      const wasCurrent = index === state.currentTrack;
      state.playlist.splice(index, 1);
      if (state.currentTrack >= state.playlist.length) state.currentTrack = Math.max(0, state.playlist.length - 1);
      writeStorage(STORAGE.playlist, state.playlist);
      if (wasCurrent) playTrack(state.currentTrack, false);
      renderPlaylist();
    });
    row.append(number, name, duration, remove);
    row.addEventListener('click', () => playTrack(index, true));
    container.append(row);
  });
}
function playTrack(index, autoplay = true) {
  if (!state.playlist.length) return;
  state.currentTrack = (index + state.playlist.length) % state.playlist.length;
  const track = state.playlist[state.currentTrack];
  const audio = $('#audioPlayer');
  audio.src = track.url;
  $('#trackTitle').textContent = track.name;
  $('#trackArtist').textContent = `${state.currentTrack + 1} / ${state.playlist.length} · Tệp trên thiết bị`;
  if (autoplay) audio.play().catch((error) => showToast(`Không phát được tệp âm thanh: ${error.message}`));
  else audio.pause();
  $('#playPauseButton').textContent = autoplay ? 'Ⅱ' : '▶';
  $('#playPauseButton').title = autoplay ? 'Tạm dừng' : 'Phát';
  renderPlaylist();
}
function nextTrack() {
  if (!state.playlist.length) return;
  if (state.shuffle && state.playlist.length > 1) {
    let next;
    do { next = Math.floor(Math.random() * state.playlist.length); } while (next === state.currentTrack);
    playTrack(next);
  } else playTrack(state.currentTrack + 1);
}
function togglePlayback() {
  const audio = $('#audioPlayer');
  if (!state.playlist.length) return showToast(localized('noTracks', 'Chưa có bài hát'));
  if (audio.paused) {
    if (!audio.src) playTrack(state.currentTrack);
    else audio.play().catch((error) => showToast(`Không phát được nhạc: ${error.message}`));
  } else audio.pause();
}

function exportCsv() {
  const entries = historyForCurrentLocation();
  const header = ['date', 'location', 'temperature', 'condition'];
  const rows = entries.map((entry) => [
    entry.date, `"${String(entry.location).replaceAll('"', '""')}"`,
    (state.settings.temperature === 'fahrenheit' ? entry.temperatureCelsius * 9 / 5 + 32 : entry.temperatureCelsius).toFixed(1),
    `"${weatherDescription(entry.code)}"`
  ].join(','));
  window.weatherDesktop.saveCsv([header.join(','), ...rows].join('\r\n'))
    .then((saved) => { if (saved) showToast('Đã xuất dữ liệu CSV.'); })
    .catch((error) => showToast(`Xuất CSV thất bại: ${error.message}`));
}
function exportPdf() {
  window.weatherDesktop.savePdf()
    .then((saved) => { if (saved) showToast('Đã xuất báo cáo PDF.'); })
    .catch((error) => showToast(`Xuất PDF thất bại: ${error.message}`));
}

function geolocate() {
  if (!navigator.geolocation) {
    showToast('Thiết bị không hỗ trợ định vị.');
    return;
  }
  navigator.geolocation.getCurrentPosition((position) => {
    const { latitude, longitude } = position.coords;
    state.currentLocation = {
      id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`, name: 'Vị trí của bạn',
      country: '', latitude, longitude, favorite: false, nickname: ''
    };
    renderLocations();
    loadWeather();
    if (state.mapInitialized) updateMap();
  }, (error) => {
    $('#autoLocation').checked = false;
    state.settings.autoLocation = false;
    saveSettings();
    showToast(`Không thể lấy vị trí: ${error.message}. Bạn vẫn có thể tìm địa điểm thủ công.`);
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 15 * 60 * 1000 });
}

function bindEvents() {
  $$('.nav-link').forEach((button) => button.addEventListener('click', () => changePanel(button.dataset.panel)));
  $$('[data-panel-link]').forEach((button) => button.addEventListener('click', () => changePanel(button.dataset.panelLink)));
  $('#locationSearch').addEventListener('input', (event) => {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(() => searchPlaces(event.target.value), 350);
  });
  $('#locationSearch').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && state.searchMatches[0]) selectSearchResult(state.searchMatches[0]);
    if (event.key === 'Escape') $('#searchResults').classList.add('hidden');
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.search-wrap')) $('#searchResults').classList.add('hidden');
  });
  $('#refreshButton').addEventListener('click', () => loadWeather());
  $('#unitToggle').addEventListener('click', () => {
    state.settings.temperature = state.settings.temperature === 'celsius' ? 'fahrenheit' : 'celsius';
    $('#unitToggle').textContent = state.settings.temperature === 'celsius' ? '°C' : '°F';
    saveSettings();
    loadWeather();
  });
  $('#themeToggle').addEventListener('click', () => {
    state.settings.theme = document.body.classList.contains('theme-light') ? 'dark' : 'light';
    saveSettings();
    updateTheme();
    $('#themeMode').value = state.settings.theme;
  });
  $('#favoriteButton').addEventListener('click', () => {
    const existing = state.locations.find((item) => item.id === state.currentLocation.id);
    if (!existing) return openLocationDialog();
    existing.favorite = !existing.favorite;
    state.currentLocation = existing;
    writeStorage(STORAGE.locations, state.locations);
    renderLocations();
    renderPlaceHeading();
  });
  $('#addLocationButton').addEventListener('click', openLocationDialog);
  $('#closeModalButton').addEventListener('click', () => $('#locationDialog').classList.add('hidden'));
  $('#cancelLocationButton').addEventListener('click', () => $('#locationDialog').classList.add('hidden'));
  $('#saveLocationButton').addEventListener('click', () => {
    const nickname = $('#locationNickname').value.trim();
    saveCurrentPlace(nickname, $('#locationFavorite').checked);
  });
  $('#locationDialog').addEventListener('click', (event) => { if (event.target.id === 'locationDialog') event.currentTarget.classList.add('hidden'); });
  $('#googleMapsButton').addEventListener('click', openGoogleMaps);
  $('#openMapButton').addEventListener('click', openGoogleMaps);
  $('#compactButton').addEventListener('click', toggleCompact);
  $('#mapLayers').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-layer]');
    if (!button) return;
    state.activeLayer = button.dataset.layer;
    $$('#mapLayers button').forEach((item) => item.classList.toggle('active', item === button));
    updateMap();
  });
  $('#chooseMusicButton').addEventListener('click', async () => {
    try {
      const files = await window.weatherDesktop.chooseAudio();
      if (!files.length) return;
      const known = new Set(state.playlist.map((track) => track.url));
      state.playlist.push(...files.filter((file) => !known.has(file.url)));
      writeStorage(STORAGE.playlist, state.playlist);
      renderPlaylist();
      if (state.playlist.length && !$('#audioPlayer').src) playTrack(0, false);
    } catch (error) {
      showToast(`Không thể mở tệp nhạc: ${error.message}`);
    }
  });
  $('#playPauseButton').addEventListener('click', togglePlayback);
  $('#previousTrack').addEventListener('click', () => playTrack(state.currentTrack - 1));
  $('#nextTrack').addEventListener('click', nextTrack);
  $('#shuffleButton').addEventListener('click', () => {
    state.shuffle = !state.shuffle;
    $('#shuffleButton').classList.toggle('selected', state.shuffle);
  });
  $('#repeatButton').addEventListener('click', () => {
    state.repeat = !state.repeat;
    $('#repeatButton').classList.toggle('selected', state.repeat);
    $('#audioPlayer').loop = state.repeat;
  });
  $('#clearPlaylistButton').addEventListener('click', () => {
    state.playlist = [];
    state.currentTrack = 0;
    $('#audioPlayer').pause();
    $('#audioPlayer').removeAttribute('src');
    $('#trackTitle').textContent = 'Chưa chọn bài hát';
    $('#trackArtist').textContent = 'Thêm tệp nhạc từ máy tính của bạn';
    writeStorage(STORAGE.playlist, state.playlist);
    renderPlaylist();
  });
  $('#volumeSlider').addEventListener('input', (event) => { $('#audioPlayer').volume = Number(event.target.value); });
  $('#audioProgress').addEventListener('input', (event) => {
    const audio = $('#audioPlayer');
    if (Number.isFinite(audio.duration)) audio.currentTime = (Number(event.target.value) / 100) * audio.duration;
  });
  $('#audioPlayer').addEventListener('timeupdate', () => {
    const audio = $('#audioPlayer');
    $('#audioCurrentTime').textContent = formatDuration(audio.currentTime);
    $('#audioDuration').textContent = formatDuration(audio.duration);
    $('#audioProgress').value = Number.isFinite(audio.duration) && audio.duration > 0 ? (audio.currentTime / audio.duration) * 100 : 0;
  });
  $('#audioPlayer').addEventListener('play', () => { $('#playPauseButton').textContent = 'Ⅱ'; renderPlaylist(); });
  $('#audioPlayer').addEventListener('pause', () => { $('#playPauseButton').textContent = '▶'; renderPlaylist(); });
  $('#audioPlayer').addEventListener('ended', nextTrack);
  $('#weatherMusicButton').addEventListener('click', () => {
    if (!state.playlist.length) return showToast(localized('noTracks', 'Chưa có bài hát'));
    const code = state.weather?.current?.weather_code ?? 3;
    const moods = [95, 96, 99, 51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)
      ? ['acoustic', 'rain', 'lofi', 'chill', 'ambient', 'jazz']
      : code < 3 ? ['upbeat', 'happy', 'pop', 'dance', 'sun', 'energetic']
        : ['calm', 'relax', 'lofi', 'ambient', 'piano'];
    const matches = state.playlist.map((track, index) => ({ track, index }))
      .filter(({ track }) => moods.some((mood) => track.name.toLowerCase().includes(mood)));
    if (matches.length) playTrack(matches[Math.floor(Math.random() * matches.length)].index);
    else {
      state.shuffle = true;
      nextTrack();
      showToast('Không tìm thấy tên bài phù hợp với thời tiết; phát một bài trong danh sách.');
    }
    changePanel('music');
  });
  $('#exportCsvButton').addEventListener('click', exportCsv);
  $('#exportPdfButton').addEventListener('click', exportPdf);
  $('#temperatureUnit').addEventListener('change', (event) => { state.settings.temperature = event.target.value; $('#unitToggle').textContent = event.target.value === 'celsius' ? '°C' : '°F'; saveSettings(); loadWeather(); });
  $('#windUnit').addEventListener('change', (event) => { state.settings.wind = event.target.value; saveSettings(); renderWeather(); if (state.mapInitialized) updateMap(); });
  $('#precipitationUnit').addEventListener('change', (event) => { state.settings.precipitation = event.target.value; saveSettings(); loadWeather(); });
  $('#themeMode').addEventListener('change', (event) => { state.settings.theme = event.target.value; saveSettings(); updateTheme(); });
  $('#language').addEventListener('change', (event) => {
    state.settings.language = event.target.value;
    saveSettings();
    applyTranslations();
    renderPlaceHeading();
    renderWeather();
    renderSettings();
  });
  $('#alertsEnabled').addEventListener('change', (event) => { state.settings.alerts = event.target.checked; saveSettings(); if (event.target.checked) showWeatherAlert(); });
  $('#autoLocation').addEventListener('change', (event) => {
    state.settings.autoLocation = event.target.checked;
    saveSettings();
    if (event.target.checked) geolocate();
  });
  $('#startupEnabled').addEventListener('change', async (event) => {
    try { event.target.checked = await window.weatherDesktop.setStartup(event.target.checked); }
    catch (error) { event.target.checked = false; showToast(`Không thể đổi cài đặt khởi động: ${error.message}`); }
  });
  $('#compactSetting').addEventListener('change', (event) => {
    state.settings.compact = event.target.checked;
    saveSettings();
    applyCompact();
  });
  $('#showWidgetButton').addEventListener('click', () => window.weatherDesktop.showWidget().catch((error) => showToast(`Không thể mở widget: ${error.message}`)));
  window.weatherDesktop.onRefresh(() => loadWeather());
  window.weatherDesktop.onTogglePlayback(togglePlayback);
  window.weatherDesktop.onUpdateStatus(({ message }) => {
    $('#updateBanner').textContent = message;
    $('#updateBanner').classList.remove('hidden');
  });
  window.weatherDesktop.onUpdateReady(({ message }) => {
    const banner = $('#updateBanner');
    banner.replaceChildren();
    const text = document.createElement('span');
    text.textContent = message;
    const button = document.createElement('button');
    button.className = 'secondary-button';
    button.textContent = 'Khởi động lại';
    button.addEventListener('click', () => window.weatherDesktop.installUpdate().catch((error) => showToast(`Không thể cài cập nhật: ${error.message}`)));
    banner.append(text, button);
    banner.classList.remove('hidden');
  });
  $('#checkUpdatesButton').addEventListener('click', () => {
    showToast('Đang kiểm tra cập nhật…');
    window.weatherDesktop.checkUpdates().catch((error) => showToast(error.message));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.settings.compact) toggleCompact();
  });
}
function openGoogleMaps() {
  window.weatherDesktop.openMaps(state.currentLocation.latitude, state.currentLocation.longitude)
    .catch((error) => showToast(`Không thể mở Google Maps: ${error.message}`));
}
function applyCompact() {
  document.body.classList.toggle('compact-mode', state.settings.compact);
  window.weatherDesktop.setCompact(state.settings.compact).catch((error) => showToast(`Không thể đổi kích thước cửa sổ: ${error.message}`));
}
function toggleCompact() {
  state.settings.compact = !state.settings.compact;
  $('#compactSetting').checked = state.settings.compact;
  saveSettings();
  applyCompact();
}

function start() {
  $('#temperatureUnit').value = state.settings.temperature;
  $('#windUnit').value = state.settings.wind;
  $('#precipitationUnit').value = state.settings.precipitation;
  $('#themeMode').value = state.settings.theme;
  $('#language').value = state.settings.language;
  $('#unitToggle').textContent = state.settings.temperature === 'celsius' ? '°C' : '°F';
  applyTranslations();
  updateTheme();
  bindEvents();
  window.weatherDesktop.getVersion().then((version) => { $('#appVersion').textContent = `v${version}`; })
    .catch((error) => console.error('Could not read app version:', error));
  renderLocations();
  renderPlaceHeading();
  renderPlaylist();
  renderSettings();
  $('#audioPlayer').volume = Number($('#volumeSlider').value);
  if (state.playlist.length) {
    const savedTrack = state.playlist.findIndex((track) => track.url);
    if (savedTrack >= 0) playTrack(savedTrack, false);
  }
  state.currentLocation = state.locations.find((place) => place.id === state.currentLocation.id) || state.currentLocation;
  loadWeather();
  if (state.settings.autoLocation) geolocate();
  setInterval(updateTheme, 60_000);
}
start();
