"use client";

import dynamic from "next/dynamic";

/* The log-in form, which the owner's own pages never show, so they don't load it. In a
 * client file, because one imported this way by the layout itself isn't split off. */
export const Gate = dynamic(() => import("../../../_owner/Gate").then((m) => m.Gate));
