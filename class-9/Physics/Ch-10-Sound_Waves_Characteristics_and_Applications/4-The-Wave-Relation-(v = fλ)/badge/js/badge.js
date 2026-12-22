BADGE.create({
    title: "The Wave Relation",
    chapter: 10,
    topic: 4,
    class: 9,
    subject: "Physics",
    backLines: [
        "Wave Speed",
        "Frequency and Wavelength"
    ],
    formula: "v = fλ",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Wave pattern
        H.line([
            [C-120, C],
            [C-90, C-45],
            [C-60, C-65],
            [C-30, C-45],
            [C, C],
            [C+30, C+45],
            [C+60, C+65],
            [C+90, C+45],
            [C+120, C]
        ], p.line, 7);

        // Wavelength measurement
        H.arrow(C-90, C+95, C+60, C+95, p.pos, 7);
        H.arrow(C+60, C+110, C-90, C+110, p.pos, 7);

        // Wave speed direction
        H.arrow(C-115, C-100, C+115, C-100, p.pos, 7);

        // Frequency indicators
        H.line([
            [C-90, C-85],
            [C-75, C-100],
            [C-60, C-85]
        ], p.pos, 5);

        H.line([
            [C+60, C-85],
            [C+75, C-100],
            [C+90, C-85]
        ], p.pos, 5);
    }
});