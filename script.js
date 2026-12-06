const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const downloadButton = document.getElementById("download-button");
const downloadNote = document.getElementById("download-note");
const toast = document.getElementById("toast");
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

downloadButton?.addEventListener("click", () => {
  if (downloadNote) downloadNote.textContent = "No download destination is connected.";
  showToast("No download is connected yet.");
});

const STORAGE_KEY = "cloudy-local-reviews-v1";
const reviewForm = document.getElementById("review-form");
const reviewList = document.getElementById("review-list");
const reviewCount = document.getElementById("review-count");
const reviewTotal = document.getElementById("review-total");
const ratingInput = document.getElementById("review-rating");
const starButtons = [...document.querySelectorAll(".star-choice")];

let selectedRating = 5;
let reviews = [];

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (Array.isArray(saved)) reviews = saved.filter(item =>
    item && typeof item.name === "string" &&
    typeof item.message === "string" &&
    Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5
  ).slice(0, 30);
} catch {
  reviews = [];
}

function setRating(value) {
  selectedRating = value;
  if (ratingInput) ratingInput.value = String(value);
  starButtons.forEach(button => {
    const active = Number(button.dataset.rating) <= value;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(Number(button.dataset.rating) === value));
  });
}
starButtons.forEach(button => button.addEventListener("click", () => setRating(Number(button.dataset.rating))));
setRating(5);

function makeReviewCard(review) {
  const card = document.createElement("article");
  card.className = "review-card";
  const top = document.createElement("div");
  top.className = "review-card-top";
  const author = document.createElement("span");
  author.className = "review-author";
  author.textContent = review.name;
  const stars = document.createElement("span");
  stars.className = "review-stars";
  stars.textContent = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
  stars.setAttribute("aria-label", review.rating + " out of 5 stars");
  const message = document.createElement("p");
  message.className = "review-text";
  message.textContent = review.message;
  top.append(author, stars);
  card.append(top, message);
  return card;
}

function renderReviews() {
  if (!reviewList) return;
  reviewList.replaceChildren();
  if (!reviews.length) {
    const empty = document.createElement("div");
    empty.className = "empty-reviews";
    const icon = document.createElement("span");
    icon.className = "empty-icon";
    icon.textContent = "✳";
    const heading = document.createElement("h3");
    heading.textContent = "Nothing here yet";
    const copy = document.createElement("p");
    copy.textContent = "Be the first to leave a review.";
    empty.append(icon, heading, copy);
    reviewList.append(empty);
  } else {
    reviews.slice().reverse().forEach(review => reviewList.append(makeReviewCard(review)));
  }
  const count = reviews.length;
  if (reviewCount) reviewCount.textContent = String(count);
  if (reviewTotal) reviewTotal.textContent = count + (count === 1 ? " review" : " reviews");
}
renderReviews();

reviewForm?.addEventListener("submit", event => {
  event.preventDefault();
  const nameField = document.getElementById("review-name");
  const messageField = document.getElementById("review-message");
  const name = nameField.value.trim();
  const message = messageField.value.trim();
  if (!name || !message) {
    showToast("Add your name and review first.");
    return;
  }
  reviews.push({ name: name.slice(0, 28), message: message.slice(0, 400), rating: selectedRating });
  reviews = reviews.slice(-30);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    showToast("This browser could not save the review.");
    return;
  }
  reviewForm.reset();
  setRating(5);
  renderReviews();
  showToast("Review added on this device.");
});
