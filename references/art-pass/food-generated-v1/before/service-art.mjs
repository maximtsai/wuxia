// Tabletop items use the same flat fills and confident outlines as the rooms.
const ink = '#452d1e',
  cream = '#f0dfb4';
const outline = (body) =>
  `<g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const plate = `<ellipse cx="128" cy="139" rx="115" ry="40" fill="#c2b08b"/><ellipse cx="128" cy="132" rx="118" ry="38" fill="${cream}"/><ellipse cx="128" cy="132" rx="99" ry="27" fill="#e6cfa0" stroke-width="2.5"/>`;
const bun = (x, y, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-29 15Q-32-2-14-12L0-25 15-12Q34-1 29 15Q0 31-29 15Z" fill="#f2ddb3"/><path d="M0-21 0 4M-10-11-5 6M12-10 6 6" fill="none" stroke="#b7905e" stroke-width="2.5"/></g>`;
const cup = `<ellipse cx="212" cy="108" rx="33" ry="12" fill="#d6bc87"/><path d="M191 64 232 65 227 101Q212 111 196 101Z" fill="#9caa86"/><path d="M232 73Q253 68 247 87L231 92" fill="none"/><ellipse cx="212" cy="65" rx="22" ry="10" fill="#536b43"/>`;
const fish = `<path d="m41 86 31 13-32 25 5-20Z" fill="#b77f40"/><path d="M64 100Q126 47 213 93Q229 102 210 112Q125 151 64 107Z" fill="#d5a45a"/><path d="m105 83-10 31m43-41-12 43m42-40-12 35" fill="none" stroke="#76502f" stroke-width="5"/><path d="M191 86q-13 14-1 29" fill="none" stroke-width="3"/><circle cx="207" cy="98" r="3.5" fill="#30281e"/>`;

export const emblemSvg = `<circle cx="32" cy="32" r="28" fill="#1d211b" stroke="#ead7ad" stroke-width="4"/><path d="M41 10C17 18 47 28 27 38S14 49 24 56" fill="none" stroke="#ead7ad" stroke-width="6" stroke-linecap="round"/><path d="m35 39 14 2-3 13-12-2Z" fill="#bc4432" stroke="#1d211b" stroke-width="2"/>`;

export const serviceArtwork = [
  {
    name: 'dish-rice-ball',
    w: 256,
    h: 200,
    svg: outline(
      `${plate}<path d="M111 31Q126 10 140 33L184 110Q189 124 171 130L81 129Q63 125 70 108Z" fill="#f8ebcc"/><path d="m110 92 36 1 1 36-39-1Z" fill="#334537"/><path d="m94 84 5-2m20-32 4 3m30 30 3 4m-55 20 4 1" stroke="#c8b792" stroke-width="2.5"/><path d="M190 121q15-13 24-3-6 19-24 10Z" fill="#bd5b47"/>`,
    ),
  },
  {
    name: 'dish-dumplings',
    w: 256,
    h: 200,
    svg: outline(
      `<path d="M15 106h166v35q-78 42-160 0Z" fill="#b4864b"/><ellipse cx="98" cy="108" rx="85" ry="42" fill="#d7b67b"/><ellipse cx="98" cy="107" rx="73" ry="32" fill="#a67d46"/><path d="m30 143 1 13m23-6 1 15m26-10 1 16m28-17 1 16m25-20 1 15m24-23 1 14" stroke="#845a32" stroke-width="3"/>${bun(67, 91, 0.85)}${bun(125, 93, 0.85)}${bun(97, 126, 0.95)}${cup}`,
    ),
  },
  {
    name: 'dish-noodles',
    w: 256,
    h: 200,
    svg: outline(
      `<ellipse cx="126" cy="161" rx="53" ry="11" fill="#d3bd91"/><path d="M31 82q5 78 88 82 88 0 105-80Z" fill="#779b99"/><path d="M47 125q79 31 159-1" fill="none" stroke="#c7d0af" stroke-width="5"/><ellipse cx="127" cy="83" rx="99" ry="48" fill="#d0cda7"/><ellipse cx="127" cy="82" rx="88" ry="37" fill="#a96535"/><path d="M58 82q14-23 34-1t35 0 38 0m-92 15q20-18 41-1t44-2m-74-29q16-15 30 0t25 2" fill="none" stroke="#efd595" stroke-width="6"/><ellipse cx="162" cy="75" rx="26" ry="21" fill="#f3e8c4"/><circle cx="165" cy="76" r="11" fill="#e4af45"/><path d="m65 68 16-9 5 9-15 8Zm40 43 17-6 3 8-16 5Zm72-6 13-8 5 6-15 10Z" fill="#6e8e4b" stroke-width="2"/><path d="m43 34 111 64m-98-71 108 65" fill="none" stroke="#7a492a" stroke-width="4"/>`,
    ),
  },
  {
    name: 'dish-fish',
    w: 256,
    h: 200,
    svg: outline(
      `${plate}${fish}<circle cx="199" cy="139" r="16" fill="#edcc66"/><circle cx="199" cy="139" r="10" fill="#f5e2a0" stroke-width="2"/><path d="m81 147-16-11 4 17-14-5 8 14m10-7 15 1-8 9" fill="#749051" stroke="#4f663a" stroke-width="3"/>`,
    ),
  },
  {
    name: 'dish-feast',
    w: 256,
    h: 200,
    svg: outline(
      `<path d="m10 88 224-2 15 77-232 9Z" fill="#926438"/><path d="m10 88 16-15 204-2 4 15Z" fill="#b89155"/><path d="m17 172 232-9-2 10-226 11Z" fill="#6e482b"/><g transform="translate(7 5) scale(.68)">${plate}${fish}</g><path d="M30 64q4 45 45 46 40-1 43-45Z" fill="#799995"/><ellipse cx="74" cy="64" rx="45" ry="18" fill="#f0e2bc"/><path d="M39 58Q48 28 74 32q30-2 35 29" fill="#f6e9c9"/>${bun(144, 63, 0.7)}<ellipse cx="188" cy="132" rx="49" ry="22" fill="#e5d2a3"/><path d="m156 132 15-22 12 11 16-18 16 13-10 23-26 4Z" fill="#7d914d"/><path d="m177 130 7-10m12 5 8-8" stroke="#d4b877" stroke-width="3"/><g transform="translate(8 -15) scale(.96)">${cup}</g>`,
    ),
  },
  { name: 'title-emblem', w: 64, h: 64, svg: emblemSvg },
];

/** A reusable bottle drawing exported at shop size, then scaled down in the HUD. */
export function bottleArtwork(kind, color) {
  const shape =
    kind === 'concentrated'
      ? 'M37 29h22v38l9 13-3 54H31L28 80l9-13Z'
      : kind === 'fortify'
        ? 'M36 29h24v30l20 18-8 57H24L16 77l20-18Z'
        : kind === 'qi'
          ? 'M38 29h20v35c36 30 28 70-10 70S2 94 38 64Z'
          : kind === 'hybrid'
            ? 'M36 29h24v30l17 19-3 48q-25 17-52 0l-3-48 17-19Z'
            : 'M36 29h24v28c42 20 34 77-12 77S-4 77 36 57Z';
  return outline(
    `<path d="${shape}" fill="${color}" stroke="#1d211b" stroke-width="6"/><path d="${shape}" fill="none" stroke="#e7d5ad" stroke-width="3"/><path d="M33 14h30v15H33Z" fill="#a47a4d" stroke="#30271c" stroke-width="3"/><path d="M36 31h24v8H36Z" fill="#c6b18b" stroke-width="2"/>${kind === 'concentrated' ? '<path d="M32 88h34v28H32Z" fill="#e3c999" stroke-width="2"/><path d="m41 95 15 12m0-12-15 12" stroke="#a84434" stroke-width="4"/>' : '<path d="M28 95q2-17 9-21" fill="none" stroke="#f4debf" stroke-width="4"/>'}`,
  );
}
