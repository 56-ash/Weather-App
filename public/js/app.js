// Base API endpoint for weather (handled by your backend)
var weatherApi = "/weather";

// DOM Elements
const weatherForm = document.querySelector("form");
const search = document.querySelector("input");
const weatherIcon = document.querySelector(".weatherIcon i");
const weatherCondition = document.querySelector(".weatherCondition");
const tempElement = document.querySelector(".temperature span");
const locationElement = document.querySelector(".place");
const dateElement = document.querySelector(".date");
const widget = document.querySelector(".widget");
const scene = document.getElementById("weatherScene");

// Set current date
const currentDate = new Date();
const options = { month: "long" };
const monthName = currentDate.toLocaleString("en-US", options);
dateElement.textContent = new Date().getDate() + ", " + monthName;

// Handle form submit
weatherForm.addEventListener("submit", (e) => {
  e.preventDefault();
  locationElement.textContent = "Loading...";
  weatherIcon.className = "";
  tempElement.textContent = "";
  weatherCondition.textContent = "";

  showData(search.value);
});

// Get user location automatically
if ("geolocation" in navigator) {
  locationElement.textContent = "Loading...";
  navigator.geolocation.getCurrentPosition(
    function (position) {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const apiUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;

      fetch(apiUrl)
        .then((response) => response.json())
        .then((data) => {
          if (data && data.address) {
            const city =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.county;
            if (city) {
              showData(city);
            } else {
              console.error("City not found in location data.");
              locationElement.textContent = "Unable to detect city.";
            }
          } else {
            console.error("Invalid location data.");
            locationElement.textContent = "Unable to detect city.";
          }
        })
        .catch((error) => {
          console.error("Error fetching location data:", error);
          locationElement.textContent = "Unable to detect city.";
        });
    },
    function (error) {
      console.error("Error getting location:", error.message);
      locationElement.textContent = "Location access denied.";
    }
  );
} else {
  console.error("Geolocation is not available in this browser.");
  locationElement.textContent = "Geolocation not supported.";
}

// Fetch and display weather data
function showData(city) {
  getWeatherData(city, (result) => {
    if (result.cod == 200) {
      const weatherType = result.weather[0].main.toLowerCase();
      const iconMap = {
        clear: "wi-day-sunny",
        clouds: "wi-day-cloudy",
        rain: "wi-day-rain",
        fog: "wi-day-fog",
        snow: "wi-day-snow",
        haze: "wi-day-haze",
        drizzle: "wi-day-showers",
        thunderstorm: "wi-day-thunderstorm"
      };

      weatherIcon.className = "wi " + (iconMap[weatherType] || "wi-day-cloudy");

      locationElement.textContent = result.name;
      tempElement.textContent =
        (result.main.temp - 273.15).toFixed(2) + "°";
      weatherCondition.textContent =
        result.weather[0].description.toUpperCase();

      // Update the animated background scene to match the weather
      setWeatherAnimation(weatherType);

      // Re-trigger the pop-in animation on the widget for a bit of life
      widget.classList.remove("widget-updated");
      void widget.offsetWidth; // restart CSS animation
      widget.classList.add("widget-updated");
    } else {
      locationElement.textContent = "City not found.";
      tempElement.textContent = "";
      weatherCondition.textContent = "";
      weatherIcon.className = "wi wi-na";
      setWeatherAnimation("default");
    }
  });
}

// Function to call backend API
function getWeatherData(city, callback) {
  const locationApi = weatherApi + "?address=" + encodeURIComponent(city);
  fetch(locationApi)
    .then((res) => res.json())
    .then((data) => callback(data))
    .catch((err) => {
      console.error("Error fetching weather:", err);
      locationElement.textContent = "Error fetching weather data.";
    });
}

/* ---------------------------------------------------------
   Animated weather background
   Swaps the widget background + drops in moving clouds/rain
   depending on the current weather condition.
---------------------------------------------------------- */

let rainInterval = null;

function clearScene() {
  if (rainInterval) {
    clearInterval(rainInterval);
    rainInterval = null;
  }
  scene.innerHTML = "";
  scene.className = "weather-scene";
}

function addClouds(count, fast) {
  for (let i = 0; i < count; i++) {
    const cloud = document.createElement("div");
    cloud.className = "cloud";
    cloud.style.top = 15 + i * 45 + "px";
    cloud.style.opacity = 0.55 + i * 0.15;
    cloud.style.animationDuration = (fast ? 9 : 16) + i * 5 + "s";
    cloud.style.animationDelay = -(i * 4) + "s";
    cloud.innerHTML =
      '<svg viewBox="0 0 140 70" width="' +
      (110 + i * 20) +
      '" height="' +
      (55 + i * 10) +
      '"><ellipse cx="45" cy="45" rx="45" ry="25"/><ellipse cx="85" cy="35" rx="35" ry="30"/><ellipse cx="110" cy="48" rx="30" ry="20"/></svg>';
    scene.appendChild(cloud);
  }
}

function startRain() {
  rainInterval = setInterval(() => {
    const drop = document.createElement("div");
    drop.className = "rain-drop";
    drop.style.left = Math.random() * 100 + "%";
    const duration = 0.5 + Math.random() * 0.4;
    drop.style.animationDuration = duration + "s";
    scene.appendChild(drop);
    setTimeout(() => drop.remove(), duration * 1000);
  }, 70);
}

function setWeatherAnimation(condition) {
  if (!scene) return;
  clearScene();
  const c = (condition || "").toLowerCase();

  if (c.includes("thunder")) {
    scene.classList.add("scene-storm");
    addClouds(3, true);
    startRain();
  } else if (c.includes("rain") || c.includes("drizzle") || c.includes("shower")) {
    scene.classList.add("scene-rain");
    addClouds(2, true);
    startRain();
  } else if (c.includes("snow")) {
    scene.classList.add("scene-snow");
    addClouds(2, false);
  } else if (c.includes("cloud") || c.includes("fog") || c.includes("haze") || c.includes("mist")) {
    scene.classList.add("scene-cloudy");
    addClouds(3, false);
  } else if (c.includes("clear")) {
    scene.classList.add("scene-clear");
    scene.innerHTML = '<div class="sun"></div>';
  } else {
    scene.classList.add("scene-clear");
    addClouds(1, false);
  }
}

// Nice default look before any search happens
setWeatherAnimation("clear");