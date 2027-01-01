import type { StaticImageData } from "next/image";
import type { StoryId } from "../../_worlds/ids";
import ch1 from "./_img/ch1.webp";
import ch2 from "./_img/ch2.webp";
import menu from "./_img/ch2-menu.webp";
import store from "./_img/ch2-store.webp";
import map from "./_img/ch2-map.webp";
import ch3 from "./_img/ch3.webp";
import ch4 from "./_img/ch4.webp";
import ch5 from "./_img/ch5.webp";
import drug from "./_img/ch6-drug.webp";
import tag from "./_img/ch6-tag.webp";
import grip from "./_img/ch6-grip.webp";
import ch7 from "./_img/ch7.webp";
import tall from "./_img/room-tall.webp";
import wide from "./_img/room-wide.webp";
import { SPOTS } from "./_spots";

/* Stills of the scene and its channels, for the page without a scene and for
 * the two projects that have no captures of their own. */

export const STILLS: Record<number, StaticImageData> = { 1: ch1, 2: ch2, 3: ch3, 4: ch4, 5: ch5, 6: tag, 7: ch7 };

type Drawn = { img: StaticImageData; label: string; alt: string };
export const DRAWN: Partial<Record<StoryId, Drawn[]>> = {
  sidewalk: [
    { img: menu, label: "The menu", alt: "A drawing: Rosa’s Tamales, a made-up cart, with its menu on a board. Pork tamal $4, rajas tamal $4, champurrado $3" },
    { img: store, label: "The store", alt: "The same menu as an online store on a phone, with a button to order ahead" },
    { img: map, label: "The map", alt: "The order is in, and a map on the phone shows the way to the cart" },
  ],
  proteus: [
    { img: drug, label: "The drug", alt: "A drawing: a drug sitting in the pocket of a protein" },
    { img: tag, label: "The tag", alt: "A phosphate tag lands on the protein, beside the pocket" },
    { img: grip, label: "The grip", alt: "The pocket has changed shape, and so has its grip on the drug" },
  ],
};

/** The room, and where each set is in the picture, in percent. */
export const ROOM = { wide: { img: wide, spots: SPOTS.wide }, tall: { img: tall, spots: SPOTS.tall } };
