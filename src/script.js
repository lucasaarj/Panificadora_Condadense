import { inject } from '@vercel/analytics';

// Initialize Vercel Web Analytics
inject();

const CONFIG = {
  whatsapp: "5581974005164",
  mensagem: "Olá! Gostaria de informações sobre os produtos da Panificadora Condadense."
};

document.getElementById("year").textContent = new Date().getFullYear();

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.textContent = isOpen ? "✕" : "☰";
});
nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.textContent = "☰";
}));

const filterButtons = document.querySelectorAll(".filter");
const productCards = document.querySelectorAll(".product-card");
filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    const category = button.dataset.filter;
    productCards.forEach(card => {
      card.hidden = category !== "todos" && card.dataset.category !== category;
    });
  });
});

// WhatsApp: atualize o telefone acima antes de publicar.
const whatsappLink = document.getElementById("whatsapp-link");
whatsappLink.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.mensagem)}`;


// Métricas de conversão: ações importantes dos visitantes.
const trackEvent = (name, data = {}) => {
  if (typeof window.va === "function") {
    window.va("event", { name, data });
  }
};

document.addEventListener("click", event => {
  const element = event.target.closest("a, button");
  if (!element) return;

  if (element.matches('a[href*="wa.me"]')) {
    trackEvent("whatsapp_click", {
      placement: element.classList.contains("whatsapp-float") ? "floating" : "contact_section"
    });
    return;
  }

  if (element.matches('a[href*="google.com/maps"]')) {
    trackEvent("maps_click", {
      placement: element.closest(".visit") ? "visit_section" : "location_section"
    });
    return;
  }

  if (element.matches('a[href*="instagram.com"]')) {
    trackEvent("instagram_click", { placement: element.closest("footer") ? "footer" : "page" });
    return;
  }

  if (element.matches(".filter")) {
    trackEvent("product_filter", { category: element.dataset.filter || "unknown" });
  }
});

// Mede interesse nas principais seções sem registrar dados pessoais.
// Cada seção é contabilizada no máximo uma vez por carregamento da página.
if ("IntersectionObserver" in window) {
  const observedSections = new Set();
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || observedSections.has(entry.target.id)) return;
      observedSections.add(entry.target.id);
      trackEvent("section_view", { section: entry.target.id });
      sectionObserver.unobserve(entry.target);
    });
  }, { threshold: 0.35 });

  ["produtos", "galeria", "novidades", "depoimentos", "visite", "contato"].forEach(id => {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
  });
}


// Interações modernas e acessíveis
const motionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const openingStatus = document.getElementById("opening-status");
function refreshOpeningStatus() {
  if (!openingStatus) return;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Recife", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  const value = key => parts.find(part => part.type === key)?.value;
  const day = value("weekday");
  const minutes = Number(value("hour")) * 60 + Number(value("minute"));
  const schedules = {
    Mon: [[420,720],[840,1140]], Tue: [[420,720],[840,1140]],
    Wed: [[420,720],[840,1140]], Thu: [[420,720],[840,1140]],
    Fri: [[420,720],[840,1140]], Sat: [[300,1140]], Sun: [[360,660]]
  };
  const isOpen = (schedules[day] || []).some(([start,end]) => minutes >= start && minutes < end);
  openingStatus.textContent = isOpen ? "Aberta agora" : "Fechada agora";
  openingStatus.dataset.open = String(isOpen);
}
refreshOpeningStatus();
window.setInterval(refreshOpeningStatus,60000);

// Barra de leitura, cabeçalho e botão de retorno ao topo
const progressBar = document.getElementById("scroll-progress-bar");
const backToTop = document.getElementById("back-to-top");
const siteHeader = document.querySelector(".header");
let scrollFramePending = false;
function updateScrollUI() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  if (progressBar) progressBar.style.width = Math.min(100,Math.max(0,progress)) + "%";
  if (siteHeader) siteHeader.classList.toggle("is-scrolled",window.scrollY > 12);
  if (backToTop) backToTop.classList.toggle("is-visible",window.scrollY > 520);
  scrollFramePending = false;
}
window.addEventListener("scroll",() => {
  if (scrollFramePending) return;
  scrollFramePending = true;
  window.requestAnimationFrame(updateScrollUI);
},{passive:true});
updateScrollUI();
backToTop?.addEventListener("click",() => window.scrollTo({top:0,behavior:motionReduced?"auto":"smooth"}));

// Revelação progressiva de conteúdo conforme a rolagem
if ("IntersectionObserver" in window && !motionReduced) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  },{threshold:.12,rootMargin:"0px 0px -35px 0px"});
  document.querySelectorAll(".section-heading,.intro-kicker,.product-card,.gallery-item,.update-card,.story-image,.story-content,.promise-grid > div,.contact-card,.visit-content,.location-copy,.map-frame").forEach(element => {
    element.classList.add("reveal");
    revealObserver.observe(element);
  });
}

// Galeria em tela ampliada com navegação por botões e teclado
const galleryLightbox = document.getElementById("gallery-lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxCaption = document.getElementById("lightbox-caption");
const galleryImages = Array.from(document.querySelectorAll(".gallery-item img"));
let activeGalleryIndex = 0;
function showGalleryImage(index) {
  if (!galleryImages.length || !lightboxImage) return;
  activeGalleryIndex = (index + galleryImages.length) % galleryImages.length;
  const image = galleryImages[activeGalleryIndex];
  lightboxImage.src = image.getAttribute("src");
  lightboxImage.alt = image.alt;
  lightboxCaption.textContent = image.closest("figure")?.querySelector("figcaption")?.textContent || image.alt;
}
function openGalleryImage(image) {
  activeGalleryIndex = galleryImages.indexOf(image);
  showGalleryImage(activeGalleryIndex);
  if (galleryLightbox && !galleryLightbox.open) galleryLightbox.showModal();
  trackEvent("gallery_open",{image_index:activeGalleryIndex+1});
}
document.querySelectorAll(".gallery-item").forEach(item => {
  item.tabIndex = 0;
  item.setAttribute("role","button");
  item.setAttribute("aria-label","Ampliar: " + (item.querySelector("figcaption")?.textContent || "fotografia"));
  item.addEventListener("click",() => openGalleryImage(item.querySelector("img")));
  item.addEventListener("keydown",event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openGalleryImage(item.querySelector("img"));
    }
  });
});
document.querySelector(".lightbox-close")?.addEventListener("click",() => galleryLightbox?.close());
document.querySelector(".lightbox-prev")?.addEventListener("click",() => showGalleryImage(activeGalleryIndex-1));
document.querySelector(".lightbox-next")?.addEventListener("click",() => showGalleryImage(activeGalleryIndex+1));
galleryLightbox?.addEventListener("click",event => {if(event.target===galleryLightbox)galleryLightbox.close()});
galleryLightbox?.addEventListener("keydown",event => {
  if(event.key==="ArrowLeft")showGalleryImage(activeGalleryIndex-1);
  if(event.key==="ArrowRight")showGalleryImage(activeGalleryIndex+1);
});

// Carrossel de depoimentos com rolagem por toque, mouse e controles
const testimonialTrack = document.querySelector(".testimonial-track");
const testimonialPrev = document.querySelector(".testimonial-prev");
const testimonialNext = document.querySelector(".testimonial-next");
const testimonialProgress = document.querySelector(".carousel-progress span");
function updateTestimonialControls() {
  if(!testimonialTrack)return;
  const maxScroll=testimonialTrack.scrollWidth-testimonialTrack.clientWidth;
  if(testimonialPrev)testimonialPrev.disabled=testimonialTrack.scrollLeft<=3;
  if(testimonialNext)testimonialNext.disabled=testimonialTrack.scrollLeft>=maxScroll-3;
  if(testimonialProgress)testimonialProgress.style.width=(maxScroll>0?(testimonialTrack.scrollLeft/maxScroll)*100:100)+"%";
}
function moveTestimonials(direction) {
  if(!testimonialTrack)return;
  const card=testimonialTrack.querySelector(".testimonial-card");
  const gap=Number.parseFloat(getComputedStyle(testimonialTrack).gap)||0;
  const distance=card?card.getBoundingClientRect().width+gap:testimonialTrack.clientWidth;
  testimonialTrack.scrollBy({left:direction*distance,behavior:motionReduced?"auto":"smooth"});
  trackEvent("testimonial_navigation",{direction:direction>0?"next":"previous"});
}
testimonialPrev?.addEventListener("click",()=>moveTestimonials(-1));
testimonialNext?.addEventListener("click",()=>moveTestimonials(1));
testimonialTrack?.addEventListener("scroll",updateTestimonialControls,{passive:true});
window.addEventListener("resize",updateTestimonialControls);
updateTestimonialControls();

// Fecha o menu mobile ao clicar fora dele ou pressionar Escape
document.addEventListener("pointerdown",event => {
  if(!nav?.classList.contains("open"))return;
  if(nav.contains(event.target)||menuButton?.contains(event.target))return;
  nav.classList.remove("open");
  menuButton?.setAttribute("aria-expanded","false");
  if(menuButton)menuButton.textContent="☰";
});
document.addEventListener("keydown",event => {
  if(event.key!=="Escape"||!nav?.classList.contains("open"))return;
  nav.classList.remove("open");
  menuButton?.setAttribute("aria-expanded","false");
  if(menuButton)menuButton.textContent="☰";
});

// Estado acessível dos filtros de produtos
filterButtons.forEach(button => {
  button.setAttribute("aria-pressed",String(button.classList.contains("active")));
  button.addEventListener("click",() => {
    filterButtons.forEach(item => item.setAttribute("aria-pressed",String(item===button)));
  });
});
