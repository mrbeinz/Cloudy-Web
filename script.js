const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();
const toggle=document.querySelector(".menu-toggle");const links=document.querySelector(".nav-links");
if(toggle&&links){toggle.addEventListener("click",()=>{const open=links.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));toggle.setAttribute("aria-label",open?"Close navigation":"Open navigation")});links.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{links.classList.remove("open");toggle.setAttribute("aria-expanded","false")}));}
