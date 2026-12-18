BADGE.create({
    title: "STRENGTH OF ACIDS AND BASES - THE pH SCALE",
    chapter: 2,
    topic: 5,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Strength of Acids and Bases",
        "The pH Scale"
    ],
    formula: "pH · 0–14 · H3O+",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // pH scale baseline
        H.line([
            [C-140, C+65],
            [C+140, C+65]
        ], p.line, 9);

        // Acidic region
        H.sphere(C-105, C+20, 27, -1);
        H.sphere(C-55, C+20, 22, -1);

        // Neutral region
        H.sphere(C, C+20, 25, 1);

        // Basic region
        H.sphere(C+55, C+20, 22, 1);
        H.sphere(C+105, C+20, 27, -1);

        // pH scale divisions
        H.line([
            [C-110, C+55],
            [C-110, C+80]
        ], p.pos, 5);

        H.line([
            [C, C+55],
            [C, C+80]
        ], p.pos, 5);

        H.line([
            [C+110, C+55],
            [C+110, C+80]
        ], p.pos, 5);

        // Indicator arrow
        H.arrow(
            C, C-120,
            C, C-45,
            p.pos, 11
        );

        // Indicator droplet
        H.sphere(C, C-145, 20, -1);
    }
});