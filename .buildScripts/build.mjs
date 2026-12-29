import { buildIconCSSLibraries, createIconCSS } from "../src/Utils/Icons/icon-builder.mjs";

Promise.all([
    buildIconCSSLibraries(),
    createIconCSS("Assets/CCIcons"),
    createIconCSS("Assets/Icons"),
    createIconCSS("Assets/LoginIcons")
]).then(() => console.log("Icons Created"))