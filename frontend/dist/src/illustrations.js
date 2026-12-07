export function icon(name, size = 20) {
  const paths = {
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8.5A2.5 2.5 0 1 1 11 5.5L12 8Zm0 0h3.5A2.5 2.5 0 1 0 13 5.5L12 8Z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6m2 10v-3a6 6 0 0 0-3-5"/>',
    spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    link: '<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 3 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 1)"/>',
    bag: '<path d="M5 7h14l1 14H4L5 7Zm3 0V6a4 4 0 0 1 8 0v1"/>',
    truck: '<path d="M1 4h13v13H1V4Zm13 5h5l4 5v3h-9M5 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm14 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    send: '<path d="m21 3-7 18-4-7-7-4L21 3Zm0 0L10 14"/>',
    camera: '<rect x="3" y="6" width="18" height="15" rx="3"/><path d="m8 6 1-3h6l1 3"/><circle cx="12" cy="13" r="4"/>',
    refresh: '<path d="M20 7A9 9 0 1 0 21 15M20 2v6h-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.1"/>',
    leaf: '<path d="M21 3C9 2 2 8 5 15s16 2 16-12ZM3 21 16 8"/>',
    note: '<rect x="4" y="3" width="16" height="19" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.gift}</svg>`;
}
export const spark = '<svg class="walmart-spark" viewBox="0 0 44 44" aria-hidden="true"><g stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><path d="M22 4v9m0 18v9M6.4 13l7.8 4.5m15.6 9L37.6 31M6.4 31l7.8-4.5m15.6-9 7.8-4.5"/></g></svg>';
export function productArt(product) {
  const name = product.name.toLowerCase();
  let shape;
  if (/film/.test(name) && !/camera|album/.test(name)) shape = '<rect x="28" y="18" width="44" height="66" rx="8" fill="#274755"/><rect x="28" y="35" width="44" height="30" fill="#ffcf52"/><rect x="38" y="11" width="24" height="9" rx="3" fill="#172f39"/><path d="M35 42h30M35 50h18" stroke="#8d6621" stroke-width="3"/><text x="50" y="61" text-anchor="middle" fill="#4e3a1a" font-size="8" font-family="Arial" font-weight="700">35mm</text>';
  else if (/camera/.test(name) && !/bag|strap|tripod/.test(name)) shape = '<path d="M33 26 38 18h24l6 8" fill="#70918b"/><rect x="14" y="26" width="73" height="53" rx="12" fill="#9eb9b1"/><rect x="19" y="31" width="63" height="15" rx="7" fill="#bfd0cb"/><circle cx="51" cy="54" r="23" fill="#55766f"/><circle cx="51" cy="54" r="16" fill="#203d43"/><circle cx="51" cy="54" r="10" fill="#345e6b"/><circle cx="47" cy="50" r="4" fill="#8eafba"/><rect x="68" y="33" width="12" height="8" rx="2" fill="#f9f2d9"/><path d="M20 31v10" stroke="#d9e3de" stroke-width="4"/>';
  else if (/backpack|daypack|bag|packing|luggage/.test(name)) shape = '<path d="M37 22v-5a13 13 0 0 1 26 0v5" fill="none" stroke="#8a6c4b" stroke-width="5"/><rect x="23" y="20" width="54" height="66" rx="20" fill="#b9a17c"/><path d="M25 48h50" stroke="#816c51" stroke-width="3"/><rect x="32" y="51" width="36" height="25" rx="9" fill="#d0bd9c"/><path d="M40 24v14m20-14v14" stroke="#e2d4b9" stroke-width="4"/><rect x="45" y="56" width="10" height="6" rx="2" fill="#6f7b65"/>';
  else if (/headphone|earbud|speaker|audio/.test(name)) shape = '<path d="M23 57V43a27 27 0 0 1 54 0v14" fill="none" stroke="#637991" stroke-width="11"/><rect x="17" y="49" width="18" height="33" rx="8" fill="#293c53"/><rect x="65" y="49" width="18" height="33" rx="8" fill="#293c53"/><path d="M28 57v17m44-17v17" stroke="#a9b8c8" stroke-width="3"/>';
  else if (product.category === 'Gaming') shape = '<path d="M27 34h46c11 0 20 41 10 45-9 4-16-14-21-14H38c-5 0-12 18-21 14-10-4-1-45 10-45Z" fill="#56618b"/><path d="M30 44v17m-8-8h16" stroke="#e2e4ee" stroke-width="5" stroke-linecap="round"/><circle cx="68" cy="46" r="4" fill="#ffcf52"/><circle cx="77" cy="55" r="4" fill="#99c6bd"/><circle cx="44" cy="59" r="5" fill="#303853"/><circle cx="56" cy="59" r="5" fill="#303853"/>';
  else if (product.category === 'Books' || /album|journal|book/.test(name)) shape = '<path d="M27 17h45v65H27a7 7 0 0 1-7-7V24a7 7 0 0 1 7-7Z" fill="#597c91"/><path d="M29 17v65" stroke="#3d5b6d" stroke-width="4"/><rect x="38" y="29" width="25" height="30" rx="2" fill="#d5e6e6"/><path d="m42 53 7-10 5 6 6-13" fill="none" stroke="#8cab9e" stroke-width="3"/><path d="M33 76h35" stroke="#e9e7dd" stroke-width="5"/>';
  else if (product.category === 'Beauty') shape = '<rect x="20" y="36" width="27" height="47" rx="6" fill="#deb5a7"/><rect x="25" y="23" width="17" height="15" rx="3" fill="#fff7eb"/><rect x="54" y="29" width="25" height="54" rx="5" fill="#a7bdb2"/><rect x="59" y="17" width="15" height="14" rx="3" fill="#577b6b"/><path d="M26 56h15m19-5h13" stroke="#fff8ef" stroke-width="4"/>';
  else if (product.category === 'Fitness') shape = '<rect x="24" y="19" width="54" height="66" rx="7" fill="#b1abc4"/><path d="M32 28v48m7-48v48m7-48v48m7-48v48m7-48v48m7-48v48" stroke="#9791ad" stroke-width="2"/><ellipse cx="51" cy="22" rx="27" ry="9" fill="#c8c3d5"/><ellipse cx="51" cy="22" rx="14" ry="4" fill="#91889f"/>';
  else if (product.category === 'Arts & Crafts') shape = '<rect x="17" y="31" width="65" height="47" rx="8" fill="#e0d1b2"/><rect x="23" y="38" width="53" height="32" rx="4" fill="#f7f1e5"/><g><circle cx="34" cy="47" r="5" fill="#cc8a7d"/><circle cx="49" cy="47" r="5" fill="#e2bd5f"/><circle cx="64" cy="47" r="5" fill="#81a699"/><circle cx="34" cy="61" r="5" fill="#7d9fb5"/><circle cx="49" cy="61" r="5" fill="#a79ac1"/><circle cx="64" cy="61" r="5" fill="#64788a"/></g><path d="m67 15-4 18" stroke="#92734b" stroke-width="5"/>';
  else if (product.category === 'Outdoors') shape = '<path d="m12 79 37-59 39 59Z" fill="#8ba899"/><path d="m49 20 8 59H28Z" fill="#b6c7a9"/><path d="m49 41-14 38h28Z" fill="#3c655c"/><path d="M8 80h84" stroke="#4d7161" stroke-width="4"/>';
  else shape = '<rect x="29" y="38" width="43" height="44" rx="7" fill="#c0ad95"/><ellipse cx="50" cy="38" rx="22" ry="7" fill="#e1d5c2"/><path d="M50 37V25" stroke="#887159" stroke-width="3"/><path d="M50 24c-11-9 2-18 0-23 10 12 10 19 0 23Z" fill="#efbe5f"/><rect x="35" y="50" width="31" height="21" rx="3" fill="#f4ecdf"/><path d="M43 58h15m-15 5h10" stroke="#b09b7b" stroke-width="2"/>';
  return `<svg class="product-art" viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="88" rx="33" ry="5" fill="currentColor" opacity=".07"/>${shape}</svg>`;
}
