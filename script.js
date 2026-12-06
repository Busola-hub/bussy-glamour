// Add the business WhatsApp number here in international format, without + or spaces.
const WHATSAPP_NUMBER = "ADD_NUMBER_HERE";
const enquiryText = "Hello Bussy Glamour, I'd like to ask about makeup services, availability and pricing.";
const whatsappUrl = WHATSAPP_NUMBER === "ADD_NUMBER_HERE"
  ? "#contact"
  : "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(enquiryText);

document.querySelectorAll(".whatsapp-link").forEach((link) => {
  link.href = whatsappUrl;
  if (WHATSAPP_NUMBER === "ADD_NUMBER_HERE") {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      alert("The WhatsApp number still needs to be added in script.js.");
    });
  }
});

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav-links");
menuButton.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}));
document.getElementById("year").textContent = new Date().getFullYear();