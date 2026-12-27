'use strict';
// Ein Eintrag je Projekt. Beide Seiten nutzen dieselbe Liste.
// Bei Projekten ohne Vermietung das Feld "miete" weglassen.
// Pro Bild stehen Titel, Dateiname, Breite, Höhe und Alternativtext.
window.TavInvestProjekte = [
  {
    id: 'reihenhaeuser',
    titel: 'Drei Reihenhäuser',
    ort: 'Soltau-Wolterdingen',
    flaeche: 'ca. 120 m²',
    erstbezug: '2027-12-01',
    miete: { kalt: 1390, nebenkosten: 150 },
    text: 'Jedes Haus hat einen eigenen Eingang, eine Terrasse und einen offenen Wohn- und Essbereich. Die Häuser sind im KfW-55-Standard mit Luft-Wasser-Wärmepumpe, Photovoltaik und dezentraler Lüftung geplant.',
    anfrage: 'Reihenhaus anfragen',
    bilder: [
      ['Gartenseite', 'gartenseite.webp', 1672, 941, 'Gartenseite der drei Reihenhäuser mit Klinkerfassade, Terrassen und Solarmodulen auf dem Dach'],
      ['Erdgeschoss', 'erdgeschoss.webp', 869, 716, 'Drei separate Eingänge, jeweils mit Flur, Hauswirtschaftsraum, WC und offenem Wohnbereich mit Küche.'],
      ['Obergeschoss', 'obergeschoss.webp', 808, 724, 'In jedem Haus liegen Schlafzimmer, Kinderzimmer, Arbeitszimmer und Bad im Obergeschoss.'],
      ['Dachgeschoss', 'dachgeschoss.webp', 872, 708, 'Drei getrennte Dachböden mit eigener Treppe. Die gestrichelten Linien zeigen die Höhen unter der Dachschräge.']
    ]
  }
];
