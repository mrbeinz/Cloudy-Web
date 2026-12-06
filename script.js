// Keep the page independent of third-party services and scripts.
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
