import { cache, Suspense } from "react";
import { connection } from "next/server";
import { getDb } from "@/lib/db";

export const defaults = {
  "home": {
    "intro": "VisualSec brings together our engineering team and verified developers to distribute secure DNS, IPTV, and network automation software.",
    "title": "Discover and publish trusted ISP & security software"
  },
  "about-us": {
    "intro": "At VisualSec, our mission is to simplify and secure the digital infrastructure of ISPs, enterprises, and communities. We believe advanced network systems, automation tools, and digital platforms should be accessible, reliable, and built for long-term resilience\u2014smart, fast, and secure.",
    "title": "Empowering networks through intelligent, reliable solutions."
  },
  "services": {
    "intro": "From GPON, DOCSIS, and BGP network consultancy to turnkey IPTV headends and custom ISP software, VisualSec helps operators and enterprises deploy reliable systems with clarity.",
    "title": "Network infrastructure, digital broadcasting, and software built to scale."
  },
  "contact-us": {
    "intro": "We'd love to hear from you. Reach out about network consultancy, software licensing, custom development, or technical support.",
    "title": "Good things start with a conversation."
  }
};

type Props = { page: keyof typeof defaults; field: "title" | "intro" };
const readCopy = cache(async (page: string) => {
  await connection();
  return (await getDb().query("SELECT title,intro FROM site_copy WHERE page=$1",[page])).rows[0];
});

async function Content({page,field}: Props) {
  return (await readCopy(page))?.[field] ?? defaults[page][field];
}

export function PageCopy(props: Props) {
  return <Suspense fallback={defaults[props.page][props.field]}><Content {...props} /></Suspense>;
}
