BADGE.create({
    title: "FORMATION AND PROPERTIES OF IONIC COMPOUNDS",
    chapter: 3,
    topic: 4,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Ionic Compound Formation",
        "Electron Transfer · Cations",
        "Anions · Ionic Bonding"
    ],
    formula: "Na → Na⁺ + e⁻",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central ionic bond representation
        H.sphere(C - 35, C, 38, 1);
        H.sphere(C + 35, C, 38, -1);

        // Electron transfer: upper-left
        H.line([[C - 25, C - 35], [C - 95, C - 105]], p.line, 7);
        H.sphere(C - 110, C - 120, 23, 1);
        H.arrow(C - 85, C - 95, C - 55, C - 60, p.pos, 8);

        // Positive ion formation: upper-right
        H.line([[C + 35, C - 30], [C + 105, C - 100]], p.line, 7);
        H.sphere(C + 120, C - 115, 25, 1);
        H.arrow(C + 60, C - 65, C + 90, C - 95, p.pos, 8);

        // Negative ion formation: lower-left
        H.line([[C - 35, C + 30], [C - 105, C + 100]], p.line, 7);
        H.sphere(C - 120, C + 115, 25, -1);
        H.arrow(C - 90, C + 85, C - 60, C + 55, p.pos, 8);

        // Ionic crystal lattice: lower-right
        H.line([[C + 35, C + 30], [C + 105, C + 100]], p.line, 7);
        H.sphere(C + 120, C + 115, 25, -1);
        H.arrow(C + 90, C + 85, C + 60, C + 55, p.pos, 8);

        // Electrostatic attraction indicators
        H.line([[C - 15, C - 5], [C + 15, C - 5]], p.pos, 6);
        H.line([[C - 15, C + 5], [C + 15, C + 5]], p.pos, 6);

        // Ionic bond energy indicators
        H.line([[C - 60, C - 65], [C - 80, C - 85]], p.pos, 5);
        H.line([[C + 60, C + 65], [C + 80, C + 85]], p.pos, 5);
    }
});