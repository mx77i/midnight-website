import type { StaticImageData } from "next/image";
import lamborghiniDubai from "../../public/images/photo/lamborghini-dubai.jpg";
import heroM5 from "../../public/images/photo/hero-m5.jpg";
import community911 from "../../public/images/photo/community-911-lineup.jpg";
import gt3White from "../../public/images/photo/gt3-white.jpg";
import aventadorAbuDhabi from "../../public/images/photo/aventador-abu-dhabi.jpg";
import sClass from "../../public/images/photo/s-class-night.jpg";
import m4 from "../../public/images/photo/m4-orange.jpg";
import e63 from "../../public/images/photo/hero-e63s.jpg";
import jebelJais from "../../public/images/photo/drives-jebel-jais.jpg";
import r8 from "../../public/images/photo/r8-night.jpg";
import amgDesert from "../../public/images/photo/apply-amg-desert.jpg";
import communityLineup from "../../public/images/photo/community-lineup.jpg";

/**
 * Licensed Unsplash photography (see public/images/photo/CREDITS.md), shown on the Gallery page
 * ONLY until the first real club photo is uploaded in Admin → Gallery. Labelled as preview
 * imagery on the page; never captioned as a club event.
 */
export const PREVIEW_GALLERY: { id: string; src: StaticImageData; alt: string; position?: string }[] = [
  { id: "p1", src: lamborghiniDubai, alt: "An orange Lamborghini Huracán in a Dubai showroom", position: "30% 60%" },
  { id: "p2", src: heroM5, alt: "A black BMW M5 Competition at night" },
  { id: "p3", src: gt3White, alt: "The rear wing of a white Porsche 911 GT3" },
  { id: "p4", src: m4, alt: "An orange BMW M4 under car park lights" },
  { id: "p5", src: amgDesert, alt: "A Mercedes-AMG GLE Coupé in the desert at sunset" },
  { id: "p6", src: community911, alt: "Classic Porsche 911s lined up at a Dubai meet", position: "50% 55%" },
  { id: "p7", src: sClass, alt: "A silver Mercedes-Benz at speed through a city at night" },
  { id: "p8", src: jebelJais, alt: "Cars on the Jebel Jais mountain road" },
  { id: "p9", src: aventadorAbuDhabi, alt: "A red Lamborghini Aventador in front of the Etihad Towers, Abu Dhabi", position: "40% 75%" },
  { id: "p10", src: e63, alt: "The rear of a black Mercedes-AMG E 63 S on a wet street" },
  { id: "p11", src: r8, alt: "A yellow Audi R8 parked at night" },
  { id: "p12", src: communityLineup, alt: "A BMW M3 leading two cars down a lamp-lit street at night" },
];
