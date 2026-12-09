import {closedColoringArt} from "../../../../lib/novea-closed-coloring-art";
import artwork from "../../../../lib/novea-gallery-artwork-2026.json";

export const runtime = "nodejs";
export const revalidate = 0;

/** Replacement: clean closed outlines, white background, colorable snowflakes. */
const snowmanSvg="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 900 650\" width=\"900\" height=\"650\"><rect width=\"900\" height=\"650\" fill=\"white\"/><g fill=\"white\" stroke=\"black\" stroke-width=\"4.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n<!-- snowy hills -->\n<path d=\"M30 573Q95 536 162 563Q212 542 266 568L324 567M572 569Q629 545 679 566Q758 535 870 577\" fill=\"none\"/>\n<!-- fir trees as closed coloring regions -->\n<path d=\"M141 548V510H164V548Z\"/><path d=\"M153 338L120 396L139 389L103 448Q118 462 139 450L91 501Q119 524 153 502Q190 524 214 500L170 449Q197 463 204 450L172 389L187 395Z\"/>\n<path d=\"M743 547V514H764V547Z\"/><path d=\"M755 356L724 412L740 405L711 458Q728 467 741 453L696 505Q727 524 755 502Q790 524 815 505L772 454Q792 467 807 458L774 406L789 412Z\"/>\n<!-- snow body closed from collar edge -->\n<path d=\"M386 380Q343 397 322 449Q283 532 350 576Q391 606 487 605Q598 605 618 544Q640 473 586 396Q548 366 484 358Q422 352 386 380Z\"/>\n<!-- twig arms: closed outlined branch silhouettes -->\n<path d=\"M357 431L296 372L248 339L241 344L285 379L249 375L245 384L298 390L347 446Z\"/>\n<path d=\"M273 367L262 330L254 326L260 364Z\"/>\n<path d=\"M558 430L626 362L647 315L654 318L643 358L693 333L699 341L642 373L568 445Z\"/>\n<path d=\"M656 353L684 357L686 366L640 369Z\"/>\n<!-- long scarf tails -->\n<path d=\"M386 384Q363 419 339 460L310 501Q307 515 328 519L354 510Q390 470 418 413Z\"/>\n<path d=\"M420 414Q399 463 381 524Q380 535 400 543L424 542Q440 479 459 412Z\"/>\n<!-- head -->\n<circle cx=\"464\" cy=\"319\" r=\"119\"/>\n<!-- pompom and hat closed -->\n<path d=\"M396 213Q384 196 400 185Q404 166 421 169Q432 155 444 165Q460 154 472 168Q489 162 497 179Q513 183 506 201L492 225Z\"/>\n<path d=\"M365 280Q361 213 395 193Q430 177 469 196Q512 209 546 275L531 299Q453 250 374 312Z\"/>\n<path d=\"M370 277Q433 235 504 255Q537 264 553 289Q561 311 544 326Q468 283 380 334Q357 324 370 277Z\"/>\n<!-- mittens? scarf body -->\n<path d=\"M368 403Q351 378 374 357Q399 346 420 365Q458 379 501 365Q533 345 556 363Q579 390 562 412Q468 457 368 403Z\"/>\n</g>\n<!-- internal sections remain enclosed by the outline above -->\n<g fill=\"none\" stroke=\"black\" stroke-width=\"3.2\" stroke-linecap=\"round\">\n<path d=\"M400 208L403 261M422 199L429 251M445 199L455 245M471 204L483 252M497 220L509 259M393 285Q457 250 536 294\"/>\n<path d=\"M388 368Q386 388 392 417M412 370Q407 393 411 428M440 382Q435 406 440 436M470 385Q467 413 473 437M501 383Q502 405 506 431M534 373Q541 395 540 420\"/>\n<path d=\"M371 414L342 472M391 423L358 496M417 445L395 514M443 437L421 521M325 506L328 517M339 502L343 514M399 523L398 536M411 526L409 539\"/>\n</g>\n<!-- eyes and nose, cheeks -->\n<g stroke=\"black\" stroke-width=\"3.5\"><circle cx=\"431\" cy=\"307\" r=\"10\" fill=\"white\"/><circle cx=\"496\" cy=\"306\" r=\"10\" fill=\"white\"/><circle cx=\"434\" cy=\"309\" r=\"3\" fill=\"black\"/><circle cx=\"499\" cy=\"308\" r=\"3\" fill=\"black\"/><path d=\"M468 329Q488 318 506 333Q488 349 464 343Z\" fill=\"white\"/><path d=\"M441 365Q466 385 493 357\" fill=\"none\" stroke-linecap=\"round\"/></g>\n<!-- buttons with enclosed outer and holes -->\n<g fill=\"white\" stroke=\"black\" stroke-width=\"4\"><circle cx=\"488\" cy=\"472\" r=\"21\"/><circle cx=\"493\" cy=\"530\" r=\"21\"/></g><g fill=\"black\"><circle cx=\"481\" cy=\"465\" r=\"3.3\"/><circle cx=\"493\" cy=\"465\" r=\"3.3\"/><circle cx=\"481\" cy=\"477\" r=\"3.3\"/><circle cx=\"493\" cy=\"477\" r=\"3.3\"/><circle cx=\"486\" cy=\"523\" r=\"3.3\"/><circle cx=\"499\" cy=\"523\" r=\"3.3\"/><circle cx=\"486\" cy=\"535\" r=\"3.3\"/><circle cx=\"499\" cy=\"535\" r=\"3.3\"/></g>\n<!-- enclosed, white-interior snowflakes with colorable arms -->\n<g fill=\"white\" stroke=\"black\" stroke-width=\"3.2\" stroke-linejoin=\"round\"><path d=\"M221 146L226 146L226 169L241 160L250 150L256 155L246 167L231 175L249 185L263 178L267 185L255 193L235 188L235 210L227 210L227 191L213 202L208 196L224 182L206 171L193 179L188 172L201 164L220 175Z\"/><path d=\"M702 132L709 132L709 154L724 143L730 151L715 163L735 171L741 162L747 168L739 177L722 175L727 192L719 195L713 178L706 197L698 194L704 177L688 183L684 177L698 169L682 159L687 152L702 163Z\"/><path d=\"M773 245L779 245L779 263L789 254L795 261L786 271L803 279L800 287L782 281L782 297L773 297L774 282L760 291L754 285L767 276L752 269L755 261L772 268Z\"/><path d=\"M150 232L156 232L156 248L166 240L173 246L163 256L177 262L173 269L158 265L160 280L151 281L151 265L139 272L134 266L145 258L133 252L136 244L151 250Z\"/></g>\n<g fill=\"none\" stroke=\"black\" stroke-width=\"3\"><circle cx=\"616\" cy=\"202\" r=\"5\"/><circle cx=\"293\" cy=\"283\" r=\"5\"/><circle cx=\"653\" cy=\"270\" r=\"3\"/><circle cx=\"809\" cy=\"339\" r=\"4\"/></g>\n</svg>";


/**
 * Read-only, same-origin coloring images for Creative Studio.
 * All assets are original black-and-white PNGs. This endpoint only
 * serves a whitelist of 12 bundled illustrations and never processes
 * user data or touches checkout.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const {slug}=await params;
  if(Object.prototype.hasOwnProperty.call(closedColoringArt,slug))
    return new Response(closedColoringArt[slug],{
      status:200,headers:{"Content-Type":"image/svg+xml; charset=utf-8",
        "Cache-Control":"public, max-age=0, s-maxage=0, must-revalidate",
        "X-Content-Type-Options":"nosniff"}
    });
  if(slug==="cheerful-snowman")return new Response(snowmanSvg,{
    status:200,headers:{"Content-Type":"image/svg+xml; charset=utf-8",
      "Cache-Control":"public, max-age=0, s-maxage=0, must-revalidate",
      "X-Content-Type-Options":"nosniff"}
  });
  if(slug==="christmas-fireside-cat") {
    // The source image has an unwanted horizontal scan line at its top.
    // Preserve the original hand-drawn illustration and mask only that strip.
    const original=artwork["christmas-fireside-cat"];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="522" height="729" viewBox="0 0 522 729">'+
      '<image width="522" height="729" href="data:image/png;base64,'+original+'"/>'+
      '<rect x="0" y="0" width="522" height="20" fill="white"/></svg>';
    return new Response(svg,{headers:{"Content-Type":"image/svg+xml; charset=utf-8",
      "Cache-Control":"public, max-age=0, s-maxage=0, must-revalidate",
      "X-Content-Type-Options":"nosniff"}});
  }
  if(!Object.prototype.hasOwnProperty.call(artwork,slug)) {
    return new Response("Not found",{status:404});
  }
  const encoded=artwork[slug as keyof typeof artwork];
  const png=new Uint8Array(Buffer.from(encoded,"base64"));
  return new Response(png,{
    status:200,
    headers:{
      "Content-Type":"image/png",
      "Cache-Control":"public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options":"nosniff",
    },
  });
}
